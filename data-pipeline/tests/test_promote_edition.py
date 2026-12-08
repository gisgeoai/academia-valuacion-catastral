"""Tests for promote_edition.py: the evidence an edition needs to change state (no database).

Only the pure part is exercised here: the decision taken from the JSON that
data-pipeline/sql/edition_evidence.sql returns, plus the CLI with psql replaced by a double.
"""

from __future__ import annotations

import contextlib
import datetime as dt
import io
import json
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import promote_edition as pe  # noqa: E402

TODAY = dt.date(2026, 12, 8)


def evidence(status: str = "draft", municipalities: int = 125, **overrides) -> dict:
    """Evidence of a complete edition: V1-V5 passed for every municipality."""
    data = {
        "jurisdiction": "MX-MEX",
        "year": 2027,
        "decree": "Decreto 386",
        "status": status,
        "effective_from": "2027-01-01",
        "effective_to": None,
        "municipalities": municipalities,
        "checks": {
            code: {"passed": municipalities, "failed": 0, "municipalities": municipalities}
            for code in pe.CHECKS
        },
    }
    data.update(overrides)
    return data


class EvidenceProblems(unittest.TestCase):
    def test_a_complete_draft_can_become_validated(self):
        self.assertEqual(pe.evidence_problems(evidence(), "validated", TODAY), [])

    def test_promotion_is_idempotent(self):
        self.assertEqual(pe.evidence_problems(evidence("validated"), "validated", TODAY), [])
        self.assertEqual(pe.evidence_problems(evidence("in_force"), "in_force", dt.date(2027, 1, 1)), [])

    def test_an_edition_in_force_before_its_date_is_reported(self):
        """The conditions are checked even when the edition is already there: an early promotion shows up."""
        self.assertEqual(pe.evidence_problems(evidence("in_force"), "in_force", TODAY),
                         ["the edition takes effect on 2027-01-01, after 2026-12-08: "
                          "it cannot be in force yet (CFEM art. 195)"])

    def test_a_missing_layer_blocks_it(self):
        data = evidence()
        del data["checks"]["V5"]
        self.assertEqual(pe.evidence_problems(data, "validated", TODAY), ["V5 has no validation run"])

    def test_a_failed_run_blocks_it(self):
        data = evidence()
        data["checks"]["V3"] = {"passed": 124, "failed": 1, "municipalities": 125}
        self.assertEqual(pe.evidence_problems(data, "validated", TODAY), ["V3 has 1 failed run(s)"])

    def test_a_layer_must_cover_every_municipality(self):
        data = evidence()
        data["checks"]["V5"] = {"passed": 100, "failed": 0, "municipalities": 100}
        self.assertEqual(pe.evidence_problems(data, "validated", TODAY),
                         ["V5 covers 100 of 125 municipalities"])

    def test_a_layer_without_a_passed_run_blocks_it(self):
        data = evidence()
        data["checks"]["V2"] = {"passed": 0, "failed": 0, "municipalities": 125}
        self.assertIn("V2 has no passed run", pe.evidence_problems(data, "validated", TODAY))

    def test_draft_cannot_jump_to_in_force(self):
        problems = pe.evidence_problems(evidence("draft"), "in_force", TODAY)
        self.assertIn("the edition is 'draft': only 'validated' (or 'in_force' again) can become 'in_force'",
                      problems)

    def test_in_force_waits_for_the_first_of_january(self):
        problems = pe.evidence_problems(evidence("validated"), "in_force", dt.date(2026, 12, 31))
        self.assertEqual(problems, ["the edition takes effect on 2027-01-01, after 2026-12-31: "
                                    "it cannot be in force yet (CFEM art. 195)"])
        self.assertEqual(pe.evidence_problems(evidence("validated"), "in_force", dt.date(2027, 1, 1)), [])

    def test_in_force_still_needs_the_layers(self):
        data = evidence("validated")
        data["checks"]["V4"] = {"passed": 125, "failed": 2, "municipalities": 125}
        self.assertIn("V4 has 2 failed run(s)", pe.evidence_problems(data, "in_force", dt.date(2027, 1, 1)))

    def test_an_edition_without_municipalities_blocks_it(self):
        problems = pe.evidence_problems(evidence(municipalities=0), "validated", TODAY)
        self.assertIn("the jurisdiction has no municipalities in the catalog", problems)

    def test_an_unknown_target_is_an_error(self):
        with self.assertRaises(pe.PromoteError):
            pe.evidence_problems(evidence(), "published", TODAY)

    def test_the_report_names_every_layer(self):
        text = pe.report(evidence())
        self.assertIn("MX-MEX 2027 (Decreto 386): status 'draft'", text)
        for code in pe.CHECKS:
            self.assertIn(f"{code}: 125 passed, 0 failed, 125 municipalities", text)


class Cli(unittest.TestCase):
    """The CLI with psql replaced: nothing here opens a connection."""

    def run_main(self, argv: list[str], reads: dict, promoted: dict | None = None):
        calls: list[Path] = []

        def fake_psql(sql_file: Path, role: str, variables: dict) -> str:
            calls.append(sql_file)
            if sql_file == pe.EVIDENCE_SQL:
                return json.dumps(reads) + "\n"
            return json.dumps(promoted or {}) + "\n"

        out, err = io.StringIO(), io.StringIO()
        with mock.patch.object(pe, "_psql", fake_psql), \
                contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = pe.main(argv)
        return code, out.getvalue(), err.getvalue(), calls

    def test_it_promotes_and_reports(self):
        code, out, err, calls = self.run_main(
            ["--year", "2027", "--to", "validated", "--today", "2026-12-08"],
            evidence(), {"jurisdiction": "MX-MEX", "year": 2027, "status": "validated"})
        self.assertEqual(code, 0, err)
        self.assertIn("MX-MEX 2027 is now validated", out)
        self.assertEqual(calls, [pe.EVIDENCE_SQL, pe.PROMOTE_SQL])

    def test_check_only_writes_nothing(self):
        code, out, err, calls = self.run_main(
            ["--year", "2027", "--to", "validated", "--check-only", "--today", "2026-12-08"], evidence())
        self.assertEqual(code, 0, err)
        self.assertIn("ready to become validated (nothing written: --check-only)", out)
        self.assertEqual(calls, [pe.EVIDENCE_SQL])

    def test_missing_evidence_touches_nothing(self):
        data = evidence()
        del data["checks"]["V5"]
        code, out, err, calls = self.run_main(
            ["--year", "2027", "--to", "validated", "--today", "2026-12-08"], data)
        self.assertEqual(code, 1)
        self.assertIn("V5 has no validation run", err)
        self.assertEqual(calls, [pe.EVIDENCE_SQL])

    def test_an_edition_already_in_the_state_changes_nothing(self):
        code, out, err, calls = self.run_main(
            ["--year", "2027", "--to", "validated", "--today", "2026-12-08"], evidence("validated"))
        self.assertEqual(code, 0, err)
        self.assertIn("already validated: nothing to change", out)
        self.assertEqual(calls, [pe.EVIDENCE_SQL])

    def test_a_state_that_moved_meanwhile_is_reported(self):
        code, out, err, calls = self.run_main(
            ["--year", "2027", "--to", "validated", "--today", "2026-12-08"],
            evidence(), {"jurisdiction": "MX-MEX", "year": 2027, "status": "draft"})
        self.assertEqual(code, 1)
        self.assertIn("the edition is 'draft', not 'validated'", err)

    def test_an_unknown_edition_is_reported(self):
        def empty(sql_file: Path, role: str, variables: dict) -> str:
            return "\n"

        err = io.StringIO()
        with mock.patch.object(pe, "_psql", empty), contextlib.redirect_stderr(err), \
                contextlib.redirect_stdout(io.StringIO()):
            code = pe.main(["--year", "2030", "--to", "validated"])
        self.assertEqual(code, 1)
        self.assertIn("no edition MX-MEX 2030", err.getvalue())

    def test_an_invalid_role_never_reaches_psql(self):
        err = io.StringIO()
        with mock.patch.dict("os.environ", {"DB_ROLE": "bad role; DROP"}), \
                contextlib.redirect_stderr(err), contextlib.redirect_stdout(io.StringIO()):
            code = pe.main(["--year", "2027", "--to", "validated"])
        self.assertEqual(code, 1)
        self.assertIn("invalid DB_ROLE", err.getvalue())


if __name__ == "__main__":
    unittest.main()
