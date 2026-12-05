"""Tests for loading one or all municipalities (standard library only; psql is mocked).

The directories under test are built by build_land_values.py from the page fixtures 3-10
(Cuautitlan 001, Coyotepec 002 and the first rows of Huehuetoca 003).
"""

from __future__ import annotations

import contextlib
import csv
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import build_land_values as bl  # noqa: E402
import extract_land_values as ev  # noqa: E402
import load_land_values as lv  # noqa: E402
import validate_land_values as vv  # noqa: E402

FIXTURES = Path(__file__).resolve().parent / "fixtures"
REPO = Path(__file__).resolve().parents[2]
CATALOG = REPO / "data/catalogs/2027/municipalities.csv"
PAGES = {p: (FIXTURES / f"pdf_page_{p:03d}_layout.txt").read_text(encoding="utf-8") for p in range(3, 11)}
SQL = (REPO / "data-pipeline/sql/load_land_values.sql").read_text(encoding="utf-8")


def read(path: Path) -> tuple[list[str], list[list[str]]]:
    with path.open(encoding="utf-8", newline="") as handle:
        rows = list(csv.reader(handle))
    return rows[0], rows[1:]


def write(path: Path, header: list[str], rows: list[list[str]]) -> None:
    with path.open("w", encoding="utf-8", newline="") as handle:
        csv.writer(handle, lineterminator="\n").writerows([header, *rows])


class ManyDirectoriesCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.tmp = tempfile.TemporaryDirectory()
        cls.good = Path(cls.tmp.name) / "good"
        planned, _ = bl.plan_municipalities(ev.detect_ranges(PAGES), bl.load_catalog(CATALOG))
        results, failures = bl.build_municipalities(PAGES, lv.DECREE_SHA256, planned, [])
        assert not failures
        bl.write_all(results, failures, cls.good, "abc1234", "2026-12-04")

    @classmethod
    def tearDownClass(cls) -> None:
        cls.tmp.cleanup()

    def setUp(self) -> None:
        self._copy = tempfile.TemporaryDirectory()
        self.addCleanup(self._copy.cleanup)
        self.root = Path(self._copy.name) / "root"
        shutil.copytree(self.good, self.root)

    def run_main(self, *argv: str, side_effect=None) -> tuple[int, mock.Mock, str, str]:
        out, err = io.StringIO(), io.StringIO()
        with mock.patch.object(lv.subprocess, "run", side_effect=side_effect) as run, \
                contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            try:
                code = lv.main([*argv])
            except SystemExit as exit_:
                code = int(exit_.code or 0)
        return code, run, out.getvalue(), err.getvalue()

    def edit(self, directory: str, name: str, column: str, row_index: int, value: str) -> None:
        header, rows = read(self.root / directory / name)
        rows[row_index][header.index(column)] = value
        write(self.root / directory / name, header, rows)


class SelectionTest(ManyDirectoriesCase):
    def test_all_lists_every_municipality_directory_in_code_order(self) -> None:
        names = [d.name for d in lv.municipality_dirs(self.root, None)]
        self.assertEqual(names, ["001-cuautitlan", "002-coyotepec", "003-huehuetoca"])  # README.md is not a directory

    def test_one_municipality_by_code(self) -> None:
        self.assertEqual([d.name for d in lv.municipality_dirs(self.root, "002")], ["002-coyotepec"])

    def test_unknown_code_or_malformed_code_is_an_error(self) -> None:
        for code in ("999", "2", "coyotepec"):
            with self.assertRaises(lv.LoadError, msg=code):
                lv.municipality_dirs(self.root, code)

    def test_an_empty_root_is_an_error(self) -> None:
        with tempfile.TemporaryDirectory() as tmp, self.assertRaises(lv.LoadError):
            lv.municipality_dirs(Path(tmp), None)


class ValidationTest(ManyDirectoriesCase):
    def problems(self, directory: str) -> list[str]:
        return lv.validate_dir(self.root / directory, CATALOG)

    def test_generated_directories_are_valid(self) -> None:
        for directory in ("001-cuautitlan", "002-coyotepec", "003-huehuetoca"):
            self.assertEqual(self.problems(directory), [], directory)

    def test_rows_of_another_municipality_are_rejected(self) -> None:
        self.edit("002-coyotepec", lv.AREA_FILE, "municipality_code", 0, "001")
        self.assertTrue(any("municipality_code" in p and "002" in p for p in self.problems("002-coyotepec")))

    def test_summary_municipality_must_match_the_directory(self) -> None:
        path = self.root / "002-coyotepec" / lv.SUMMARY_FILE
        data = json.loads(path.read_text(encoding="utf-8"))
        data["municipality_code"] = "003"
        path.write_text(json.dumps(data), encoding="utf-8")
        self.assertTrue(any("municipality_code" in p for p in self.problems("002-coyotepec")))

    def test_a_municipality_without_bands_loads_from_a_header_only_file(self) -> None:
        directory = self.root / "002-coyotepec"
        header, _ = read(directory / lv.BAND_FILE)
        write(directory / lv.BAND_FILE, header, [])
        summary = json.loads((directory / lv.SUMMARY_FILE).read_text(encoding="utf-8"))
        summary["bands"] = 0
        (directory / lv.SUMMARY_FILE).write_text(json.dumps(summary), encoding="utf-8")
        self.assertEqual(self.problems("002-coyotepec"), [])

    def test_an_empty_band_file_is_rejected_when_the_summary_counts_bands(self) -> None:
        directory = self.root / "002-coyotepec"
        header, _ = read(directory / lv.BAND_FILE)
        write(directory / lv.BAND_FILE, header, [])
        self.assertTrue(any("bands" in p for p in self.problems("002-coyotepec")))

    def test_an_empty_area_file_is_still_rejected(self) -> None:
        directory = self.root / "002-coyotepec"
        header, _ = read(directory / lv.AREA_FILE)
        write(directory / lv.AREA_FILE, header, [])
        self.assertTrue(any("no data rows" in p for p in self.problems("002-coyotepec")))

    def test_a_quarantined_record_in_the_csv_is_rejected(self) -> None:
        header, rows = read(self.root / "001-cuautitlan" / lv.AREA_FILE)
        row = dict(zip(header, rows[0]))
        exception = vv.SourceException(
            pdf_page=int(row["source_page"]), municipio="CUAUTITLAN", zona=row["zone"], cod=row["cod"],
            record_kind="area", field="val_m2", published_value=row["value_per_m2"], treatment="quarantine",
            verified_on="2026-12-04", evidence="synthetic test",
        )
        problems = lv.validate_dir(self.root / "001-cuautitlan", CATALOG, [exception])
        self.assertTrue(any("quarantined" in p for p in problems), problems)

    def test_a_quarantine_exception_of_another_municipality_is_ignored(self) -> None:
        header, rows = read(self.root / "001-cuautitlan" / lv.AREA_FILE)
        row = dict(zip(header, rows[0]))
        exception = vv.SourceException(
            pdf_page=int(row["source_page"]), municipio="COYOTEPEC", zona=row["zone"], cod=row["cod"],
            record_kind="area", field="val_m2", published_value=row["value_per_m2"], treatment="quarantine",
            verified_on="2026-12-04", evidence="synthetic test",
        )
        self.assertEqual(lv.validate_dir(self.root / "001-cuautitlan", CATALOG, [exception]), [])

    def test_the_repository_exceptions_cover_tultitlan_by_its_decree_name(self) -> None:
        exceptions = vv.load_source_exceptions()
        self.assertEqual([lv.exception_code(e, bl.load_catalog(CATALOG)) for e in exceptions], ["008"])


class ControlRecordTest(ManyDirectoriesCase):
    def test_controls_are_the_first_rows_of_the_municipality_csv_files(self) -> None:
        controls = lv.control_record(self.root / "002-coyotepec")
        header, rows = read(self.root / "002-coyotepec" / lv.AREA_FILE)
        first = dict(zip(header, rows[0]))
        self.assertEqual(controls["municipality_code"], "002")
        self.assertEqual(controls["area"]["zone"], first["zone"])
        self.assertEqual(controls["area"]["cod"], first["cod"])
        self.assertEqual(controls["area"]["value_per_m2"], first["value_per_m2"])
        self.assertEqual(controls["area"]["blocks"], len(first["blocks"].split("|")))
        bheader, brows = read(self.root / "002-coyotepec" / lv.BAND_FILE)
        self.assertEqual(controls["band"]["street_name"], brows[0][bheader.index("street_name")])
        self.assertEqual(controls["band"]["blocks"], len(brows[0][bheader.index("blocks")].split("|")))

    def test_without_bands_there_is_no_band_control(self) -> None:
        directory = self.root / "002-coyotepec"
        header, _ = read(directory / lv.BAND_FILE)
        write(directory / lv.BAND_FILE, header, [])
        self.assertIsNone(lv.control_record(directory)["band"])


class SqlScriptTest(unittest.TestCase):
    def test_the_script_has_no_hard_coded_municipality_path(self) -> None:
        self.assertNotIn("data/land_values", SQL)
        self.assertIn("\\copy stage_area FROM 'homogeneous_areas.csv'", SQL)
        self.assertIn("\\copy stage_band FROM 'value_bands.csv'", SQL)

    def test_cuautitlan_control_record_is_kept_for_code_001_only(self) -> None:
        self.assertIn("control record (Cuautitlan zona 01 COD 004, PDF p. 3)", SQL)
        self.assertRegex(SQL, r"IF c ->> 'municipality_code' = '001'")

    def test_the_controls_and_the_municipality_code_reach_the_script(self) -> None:
        self.assertIn(":'controls'", SQL)
        self.assertIn("'municipality_code', :'summary'::jsonb ->> 'municipality_code'", SQL)

    def test_v5_is_never_written(self) -> None:
        self.assertIn("c.key IN ('V1', 'V2', 'V3', 'V4')", SQL)
        self.assertNotIn("'V5'", SQL.replace("never written", ""))


class LoadFlowTest(ManyDirectoriesCase):
    def ok(self, *args, **kwargs):
        return subprocess.CompletedProcess(args=args, returncode=0, stdout="", stderr="")

    def test_one_psql_run_per_municipality_inside_its_directory(self) -> None:
        code, run, out, _ = self.run_main("--all", "--data-root", str(self.root), side_effect=self.ok)
        self.assertEqual(code, 0)
        self.assertEqual([Path(c.kwargs["cwd"]).name for c in run.call_args_list],
                         ["001-cuautitlan", "002-coyotepec", "003-huehuetoca"])
        self.assertIn("loaded 3 of 3", out)

    def test_each_run_is_a_single_transaction_script_with_summary_and_controls(self) -> None:
        _, run, _, _ = self.run_main("--municipality", "002", "--data-root", str(self.root), side_effect=self.ok)
        (call,) = run.call_args_list
        argv = call.args[0]
        self.assertEqual(argv[0], "psql")
        self.assertIn("ON_ERROR_STOP=1", argv)
        self.assertEqual(Path(argv[argv.index("-f") + 1]), REPO / "data-pipeline/sql/load_land_values.sql")
        setting = {a.split("=", 1)[0]: a.split("=", 1)[1] for a in argv if a.startswith(("summary=", "controls=", "role="))}
        self.assertEqual(json.loads(setting["summary"])["municipality_code"], "002")
        self.assertEqual(json.loads(setting["controls"])["municipality_code"], "002")
        self.assertEqual(setting["role"], "academia_owner")
        self.assertEqual(call.kwargs["env"]["PGPORT"], os.environ.get("PGPORT", "5433"))  # the loader only sets a default

    def test_a_failing_municipality_is_reported_and_the_others_still_load(self) -> None:
        def fail_second(argv, **kwargs):
            if Path(kwargs["cwd"]).name == "002-coyotepec":
                raise subprocess.CalledProcessError(3, argv)
            return self.ok()

        code, run, out, err = self.run_main("--all", "--data-root", str(self.root), side_effect=fail_second)
        self.assertEqual(code, 1)
        self.assertEqual(run.call_count, 3)
        self.assertIn("002", err)
        self.assertIn("rolled back", err)
        self.assertIn("loaded 2 of 3", out)

    def test_v1_failure_in_any_municipality_touches_no_database(self) -> None:
        self.edit("003-huehuetoca", lv.AREA_FILE, "lot_area_m2", 0, "999999")
        code, run, _, err = self.run_main("--all", "--data-root", str(self.root), side_effect=self.ok)
        self.assertEqual(code, 1)
        run.assert_not_called()
        self.assertIn("003-huehuetoca", err)
        self.assertNotIn("001-cuautitlan:", err)

    def test_check_only_validates_everything_and_never_connects(self) -> None:
        code, run, out, _ = self.run_main("--all", "--data-root", str(self.root), "--check-only")
        self.assertEqual((code, run.call_count), (0, 0))
        self.assertIn("V1 ok: 3 municipalities", out)

    def test_a_selection_is_required(self) -> None:
        code, run, _, err = self.run_main()
        self.assertEqual(code, 2)
        self.assertIn("--municipality", err)
        run.assert_not_called()

    def test_selections_are_exclusive(self) -> None:
        code, _, _, err = self.run_main("--all", "--municipality", "001")
        self.assertEqual(code, 2)

    def test_invalid_role_never_connects(self) -> None:
        with mock.patch.dict(lv.os.environ, {"DB_ROLE": "bad role;"}):
            code, run, _, err = self.run_main("--all", "--data-root", str(self.root), side_effect=self.ok)
        self.assertEqual(code, 1)
        run.assert_not_called()


if __name__ == "__main__":
    unittest.main()
