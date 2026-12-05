"""Tests for the V1 validation of load_land_values.py (standard library only, no database).

The CSV files under test are built by build_land_values.py from the page fixtures (PDF pp. 3-8).
"""

from __future__ import annotations

import contextlib
import csv
import io
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import build_land_values as bl  # noqa: E402
import load_land_values as lv  # noqa: E402

FIXTURES = Path(__file__).resolve().parent / "fixtures"
REPO = Path(__file__).resolve().parents[2]
MUNICIPALITIES = REPO / "data/catalogs/2027/municipalities.csv"
PAGES = {p: (FIXTURES / f"pdf_page_{p:03d}_layout.txt").read_text(encoding="utf-8") for p in range(3, 9)}
REAL_SHA = lv.DECREE_SHA256
COMMITTED = REPO / "data/land_values/2027/001-cuautitlan"


def read(path: Path) -> tuple[list[str], list[list[str]]]:
    with path.open(encoding="utf-8", newline="") as handle:
        rows = list(csv.reader(handle))
    return rows[0], rows[1:]


def write(path: Path, header: list[str], rows: list[list[str]]) -> None:
    with path.open("w", encoding="utf-8", newline="") as handle:
        csv.writer(handle, lineterminator="\n").writerows([header, *rows])


class LoaderV1Case(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.tmp = tempfile.TemporaryDirectory()
        cls.good = Path(cls.tmp.name) / "good"
        result = bl.build(PAGES, REAL_SHA, "CUAUTITLAN", "001", [], first=3, last=8)
        bl.write_outputs(result, cls.good, "abc1234", "2026-12-04")

    @classmethod
    def tearDownClass(cls) -> None:
        cls.tmp.cleanup()

    def setUp(self) -> None:
        self._copy = tempfile.TemporaryDirectory()
        self.dir = Path(self._copy.name) / "001-cuautitlan"
        shutil.copytree(self.good, self.dir)
        self.addCleanup(self._copy.cleanup)

    def edit(self, name: str, column: str, row_index: int, value: str) -> None:
        header, rows = read(self.dir / name)
        rows[row_index][header.index(column)] = value
        write(self.dir / name, header, rows)

    def problems(self) -> list[str]:
        return lv.validate_dir(self.dir, MUNICIPALITIES)

    def assertRejected(self, fragment: str) -> None:
        problems = self.problems()
        self.assertTrue(any(fragment in p for p in problems), problems)


class GeneratedFilesTest(LoaderV1Case):
    def test_generated_files_are_valid(self) -> None:
        self.assertEqual(self.problems(), [])

    def test_decree_hash_constant_matches_the_catalog_loader(self) -> None:
        sql = (REPO / "data-pipeline/sql/load_catalogs.sql").read_text(encoding="utf-8")
        self.assertIn(lv.DECREE_SHA256, sql)

    @unittest.skipUnless(COMMITTED.exists(), "committed Cuautitlan files not generated yet")
    def test_committed_files_are_valid_and_match_the_control_record(self) -> None:
        self.assertEqual(lv.validate_dir(COMMITTED, MUNICIPALITIES), [])
        _, rows = read(COMMITTED / lv.AREA_FILE)
        self.assertEqual(len(rows), 81)


class HeaderAndFormatTest(LoaderV1Case):
    def test_wrong_area_header(self) -> None:
        header, rows = read(self.dir / lv.AREA_FILE)
        write(self.dir / lv.AREA_FILE, header[::-1], rows)
        self.assertRejected("header")

    def test_wrong_band_header(self) -> None:
        header, rows = read(self.dir / lv.BAND_FILE)
        write(self.dir / lv.BAND_FILE, [*header, "band_side"], rows)
        self.assertRejected("header")

    def test_missing_file(self) -> None:
        (self.dir / lv.BAND_FILE).unlink()
        self.assertRejected(lv.BAND_FILE)

    def test_cod_must_have_three_digits(self) -> None:
        self.edit(lv.AREA_FILE, "cod", 0, "04")
        self.assertRejected("cod")

    def test_zone_must_have_two_digits(self) -> None:
        self.edit(lv.AREA_FILE, "zone", 0, "1")
        self.assertRejected("zone")

    def test_band_cod_below_300_is_rejected_as_the_database_would(self) -> None:
        self.edit(lv.BAND_FILE, "cod", 0, "299")
        self.assertRejected("cod")

    def test_value_must_be_positive(self) -> None:
        self.edit(lv.AREA_FILE, "value_per_m2", 0, "0.00")
        self.assertRejected("value_per_m2")

    def test_thousands_separator_is_rejected(self) -> None:
        self.edit(lv.BAND_FILE, "value_per_m2", 0, "3,411.00")
        self.assertRejected("value_per_m2")

    def test_more_than_two_decimals_is_rejected(self) -> None:
        self.edit(lv.AREA_FILE, "frontage_m", 0, "7.123")
        self.assertRejected("frontage_m")

    def test_area_type_format(self) -> None:
        self.edit(lv.AREA_FILE, "area_type", 0, "3H")
        self.assertRejected("area_type")

    def test_page_and_line_must_be_positive_integers(self) -> None:
        self.edit(lv.AREA_FILE, "source_page", 0, "three")
        self.edit(lv.BAND_FILE, "source_line", 0, "0")
        self.assertRejected("source_page")
        self.assertRejected("source_line")

    def test_spill_format(self) -> None:
        self.edit(lv.AREA_FILE, "spill", 0, "14-3")
        self.assertRejected("spill")

    def test_empty_street_name(self) -> None:
        self.edit(lv.BAND_FILE, "street_name", 0, " ")
        self.assertRejected("street_name")


class ArithmeticAndKeysTest(LoaderV1Case):
    def test_area_must_equal_frontage_times_depth(self) -> None:
        self.edit(lv.AREA_FILE, "lot_area_m2", 0, "106")
        self.assertRejected("lot_area_m2")

    def test_blocks_must_not_be_empty(self) -> None:
        self.edit(lv.AREA_FILE, "blocks", 0, "")
        self.assertRejected("blocks")

    def test_blocks_must_be_unique_within_a_row(self) -> None:
        self.edit(lv.BAND_FILE, "blocks", 0, "028|028")
        self.assertRejected("blocks")

    def test_blocks_must_have_three_digits(self) -> None:
        self.edit(lv.BAND_FILE, "blocks", 0, "28|037")
        self.assertRejected("blocks")

    def test_unknown_municipality_code(self) -> None:
        self.edit(lv.AREA_FILE, "municipality_code", 0, "999")
        self.assertRejected("municipality_code")

    def test_wrong_sha256(self) -> None:
        self.edit(lv.AREA_FILE, "pdf_sha256", 0, "0" * 64)
        self.assertRejected("pdf_sha256")

    def test_duplicate_area_key(self) -> None:
        header, rows = read(self.dir / lv.AREA_FILE)
        write(self.dir / lv.AREA_FILE, header, [*rows, rows[0]])
        self.assertRejected("duplicate")

    def test_duplicate_band_printed_row(self) -> None:
        header, rows = read(self.dir / lv.BAND_FILE)
        write(self.dir / lv.BAND_FILE, header, [*rows, rows[0]])
        self.assertRejected("duplicate")

    def test_repeated_band_cod_on_another_line_is_allowed(self) -> None:
        header, rows = read(self.dir / lv.BAND_FILE)
        again = list(rows[0])
        again[header.index("source_line")] = "999"
        write(self.dir / lv.BAND_FILE, header, [*rows, again])
        summary = self.dir / lv.SUMMARY_FILE
        data = json.loads(summary.read_text(encoding="utf-8"))
        data["bands"] += 1
        summary.write_text(json.dumps(data), encoding="utf-8")
        self.assertEqual(self.problems(), [])


class SummaryTest(LoaderV1Case):
    def set_summary(self, change) -> None:
        path = self.dir / lv.SUMMARY_FILE
        data = json.loads(path.read_text(encoding="utf-8"))
        change(data)
        path.write_text(json.dumps(data), encoding="utf-8")

    def test_failed_check_in_summary_is_rejected(self) -> None:
        self.set_summary(lambda d: d["checks"]["V4"].update(passed=False))
        self.assertRejected("V4")

    def test_v5_in_summary_is_rejected(self) -> None:
        self.set_summary(lambda d: d["checks"].update(V5={"passed": True, "details": {}}))
        self.assertRejected("V5")

    def test_counts_must_match_csv(self) -> None:
        self.set_summary(lambda d: d.update(areas=80))
        self.assertRejected("areas")


class NoConnectionTest(LoaderV1Case):
    def run_main(self, *argv: str) -> tuple[int, mock.Mock, str]:
        err = io.StringIO()
        with mock.patch.object(lv.subprocess, "run") as run, contextlib.redirect_stderr(err):
            code = lv.main(list(argv))
        return code, run, err.getvalue()

    def test_v2_failure_never_connects(self) -> None:
        self.edit(lv.AREA_FILE, "lot_area_m2", 0, "106")
        code, run, err = self.run_main("--data-dir", str(self.dir), "--check-only")
        self.assertEqual(code, 1)
        self.assertIn("validation failed, database not touched", err)
        self.assertIn("lot_area_m2", err)
        run.assert_not_called()

    def test_header_failure_never_connects(self) -> None:
        header, rows = read(self.dir / lv.AREA_FILE)
        write(self.dir / lv.AREA_FILE, header[:-1], [r[:-1] for r in rows])
        code, run, err = self.run_main("--data-dir", str(self.dir), "--check-only")
        self.assertEqual(code, 1)
        self.assertIn("header", err)
        run.assert_not_called()

    def test_check_only_on_valid_files_does_not_connect(self) -> None:
        code, run, _ = self.run_main("--data-dir", str(self.dir), "--check-only")
        self.assertEqual(code, 0)
        run.assert_not_called()

    def test_a_directory_loads_through_psql_run_inside_it(self) -> None:
        code, run, _ = self.run_main("--data-dir", str(self.dir))
        self.assertEqual(code, 0)
        run.assert_called_once()
        self.assertEqual(Path(run.call_args.kwargs["cwd"]), self.dir)  # the SQL script reads the CSVs by relative name


if __name__ == "__main__":
    unittest.main()
