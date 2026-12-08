"""Tests for building several municipalities at once (`--all`) and the command line.

Page fixtures 3-10 give Cuautitlan (3-8), Coyotepec (8-10) and the first rows of Huehuetoca (10).
The real-PDF tests build the whole decree (about ten seconds) and are skipped without the PDF.
"""

from __future__ import annotations

import contextlib
import csv
import io
import json
import tempfile
import unittest
from pathlib import Path

import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import build_land_values as bl  # noqa: E402
import extract_land_values as ev  # noqa: E402
import validate_land_values as vv  # noqa: E402

FIXTURES = Path(__file__).resolve().parent / "fixtures"
REPO = Path(__file__).resolve().parents[2]
SHA = bl.DECREE_SHA256
PAGES = {p: (FIXTURES / f"pdf_page_{p:03d}_layout.txt").read_text(encoding="utf-8") for p in range(3, 11)}
REAL_PDF = next((p for p in bl.DEFAULT_PDFS if p.exists()), None)
COMMITTED = REPO / "data/land_values/2027/001-cuautitlan"
VERSION = "abc1234"
WHEN = "2026-12-04"
FILES = ["README.md", "homogeneous_areas.csv", "validation_report.md", "validation_summary.json", "value_bands.csv"]


def planned(pages=PAGES):
    items, _ = bl.plan_municipalities(ev.detect_ranges(pages), bl.load_catalog(bl.CATALOG_CSV))
    return items


def csv_rows(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))


class BuildMunicipalitiesTest(unittest.TestCase):
    def test_every_planned_municipality_is_built_from_its_own_range(self) -> None:
        results, failures = bl.build_municipalities(PAGES, SHA, planned(), [])
        self.assertEqual(failures, [])
        self.assertEqual([r.municipality_code for r in results], ["001", "002", "003"])
        self.assertEqual([(r.first, r.last) for r in results], [(3, 8), (8, 10), (10, 10)])
        cuautitlan = results[0]
        self.assertEqual((len(cuautitlan.areas), len(cuautitlan.bands)), (81, 9))
        self.assertTrue(all(len(r.areas) + len(r.bands) > 0 for r in results))

    def test_a_municipality_with_errors_is_reported_and_the_others_still_build(self) -> None:
        pages = dict(PAGES)
        pages[3] = PAGES[3].replace("105 3,263.00", "106 3,263.00", 1)  # V2 error in Cuautitlan only
        results, failures = bl.build_municipalities(pages, SHA, planned(), [])
        self.assertEqual([r.municipality_code for r in results], ["002", "003"])
        self.assertEqual([(f.municipality.code, f.municipality.printed_name) for f in failures], [("001", "CUAUTITLAN")])
        self.assertTrue(any(e.startswith("V2:") for e in failures[0].errors))

    def test_source_exceptions_apply_only_to_their_own_municipality(self) -> None:
        line = next(ln for ln in PAGES[3].splitlines() if " 008 " in ln and ln.lstrip().startswith("01"))
        price = line.split()[-1]
        pages = dict(PAGES)
        pages[3] = PAGES[3].replace(line, line.rstrip()[: -len(price)] + "0.0", 1)
        exception = vv.SourceException(
            pdf_page=3, municipio="CUAUTITLAN", zona="01", cod="008", record_kind="area", field="val_m2",
            published_value="0.0", treatment="quarantine", verified_on=WHEN, evidence="synthetic test",
        )
        results, failures = bl.build_municipalities(pages, SHA, planned(), [exception])
        self.assertEqual(failures, [])
        self.assertEqual([len(r.quarantined) for r in results], [1, 0, 0])


class WriteAllTest(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.root = Path(self._tmp.name)

    def test_one_directory_per_municipality_named_code_and_slug_plus_the_index(self) -> None:
        results, failures = bl.build_municipalities(PAGES, SHA, planned(), [])
        bl.write_all(results, failures, self.root, VERSION, WHEN)
        self.assertEqual(
            sorted(p.name for p in self.root.iterdir()), ["001-cuautitlan", "002-coyotepec", "003-huehuetoca", "README.md"]
        )
        for directory in ("001-cuautitlan", "002-coyotepec", "003-huehuetoca"):
            self.assertEqual(sorted(p.name for p in (self.root / directory).iterdir()), FILES)

    def test_a_failed_municipality_writes_nothing(self) -> None:
        pages = dict(PAGES)
        pages[3] = PAGES[3].replace("105 3,263.00", "106 3,263.00", 1)
        results, failures = bl.build_municipalities(pages, SHA, planned(), [])
        bl.write_all(results, failures, self.root, VERSION, WHEN)
        self.assertFalse((self.root / "001-cuautitlan").exists())
        self.assertTrue((self.root / "002-coyotepec").is_dir())

    def test_each_directory_equals_a_single_municipality_build(self) -> None:
        results, failures = bl.build_municipalities(PAGES, SHA, planned(), [])
        bl.write_all(results, failures, self.root, VERSION, WHEN)
        single = Path(self._tmp.name) / "single"
        bl.write_outputs(results[1], single, VERSION, WHEN)
        for name in FILES:
            self.assertEqual((self.root / "002-coyotepec" / name).read_bytes(), (single / name).read_bytes(), name)


class IndexTest(unittest.TestCase):
    def build(self, tamper: bool = False) -> str:
        pages = dict(PAGES)
        if tamper:
            pages[3] = PAGES[3].replace("105 3,263.00", "106 3,263.00", 1)
        results, failures = bl.build_municipalities(pages, SHA, planned(), [])
        return bl.index_md(results, failures, VERSION, WHEN)

    def test_index_lists_every_municipality_with_counts_and_status(self) -> None:
        text = self.build()
        self.assertIn("| 001 | CUAUTITLAN | 3-8 | 81 | 9 | 0 |", text)
        self.assertIn("[001-cuautitlan](001-cuautitlan/)", text)
        self.assertRegex(text, r"\| 002 \| COYOTEPEC \| 8-10 \|")
        self.assertIn("V5", text)
        self.assertIn(VERSION, text)
        self.assertNotIn("FALLÓ", text)

    def test_index_without_a_summary_says_v5_is_pending(self) -> None:
        self.assertIn("V5 pendiente", self.build())

    def test_write_all_reads_the_summary_next_to_the_output_root(self) -> None:
        results, failures = bl.build_municipalities(dict(PAGES), SHA, planned(), [])
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / bl.V5_DIR_NAME).mkdir()
            (root / bl.V5_DIR_NAME / "summary.json").write_text(json.dumps(
                [{"municipality_code": "001", "sampled": 5, "differences": 0,
                  "passed": True, "seed": 20261208}]), encoding="utf-8")
            bl.write_all(results, failures, root, VERSION, WHEN)
            self.assertIn("V1-V5 aprobadas", (root / "001-cuautitlan" / "README.md").read_text(encoding="utf-8"))
            self.assertIn("V5 pendiente", (root / "002-coyotepec" / "README.md").read_text(encoding="utf-8"))

    def test_index_reports_v5_per_municipality_from_the_summary(self) -> None:
        v5 = {"001": {"municipality_code": "001", "sampled": 5, "differences": 0, "passed": True, "seed": 20261208},
              "002": {"municipality_code": "002", "sampled": 3, "differences": 1, "passed": False, "seed": 20261208}}
        results, failures = bl.build_municipalities(dict(PAGES), SHA, planned(), [])
        text = bl.index_md(results, failures, VERSION, WHEN, v5=v5)
        self.assertNotIn("V5 pendiente", text)
        self.assertRegex(text, r"\| 001 \|.*\| OK \(5\) \|")
        self.assertRegex(text, r"\| 002 \|.*\| FALLÓ \(3\) \|")

    def test_index_reports_a_failed_municipality_with_its_errors(self) -> None:
        text = self.build(tamper=True)
        self.assertRegex(text, r"\| 001 \| CUAUTITLAN \| 3-8 \|.*FALLÓ")
        self.assertIn("V2:", text)
        self.assertIn("no se escribió", text)

    def test_index_is_deterministic(self) -> None:
        self.assertEqual(self.build(), self.build())


def run_main(*argv: str) -> tuple[int, str, str]:
    out, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        try:
            code = bl.main(list(argv))
        except SystemExit as exit_:
            code = int(exit_.code or 0)
    return code, out.getvalue(), err.getvalue()


class CommandLineTest(unittest.TestCase):
    def test_a_municipality_or_all_is_required_and_not_both(self) -> None:
        for argv in ([], ["--all", "--municipality", "001"]):
            code, _, err = run_main(*argv)
            self.assertEqual(code, 2, argv)
            self.assertIn("--municipality", err)

    def test_first_and_last_go_together_and_need_a_municipality(self) -> None:
        for argv in (["--municipality", "001", "--first", "3"], ["--all", "--first", "3", "--last", "8"]):
            code, _, err = run_main(*argv)
            self.assertEqual(code, 2, argv)
            self.assertIn("--first", err)

    def test_unknown_municipality_aborts_without_files(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            code, _, err = run_main("--municipality", "NO EXISTE", "--out", str(Path(tmp) / "x"))
            self.assertEqual(code, 1)
            self.assertIn("NO EXISTE", err)
            self.assertFalse((Path(tmp) / "x").exists())


@unittest.skipUnless(REAL_PDF, "decree PDF not available")
class RealPdfTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.tmp = tempfile.TemporaryDirectory()
        cls.root = Path(cls.tmp.name) / "land_values"
        cls.code, cls.out, cls.err = run_main(
            "--pdf", str(REAL_PDF), "--all", "--out", str(cls.root), "--extracted-on", WHEN, "--pipeline-version", VERSION
        )

    @classmethod
    def tearDownClass(cls) -> None:
        cls.tmp.cleanup()

    def directories(self) -> list[Path]:
        return sorted(p for p in self.root.iterdir() if p.is_dir())

    def test_all_125_municipalities_are_written_and_the_run_succeeds(self) -> None:
        self.assertEqual((self.code, self.err), (0, ""))
        names = [p.name for p in self.directories()]
        self.assertEqual(len(names), 125)
        self.assertEqual([n[:3] for n in names], [f"{i:03d}" for i in range(1, 126)])
        self.assertIn("124-san-jose-del-rincon", names)
        self.assertIn("121-cuautitlan-izcalli", names)
        self.assertTrue((self.root / "README.md").is_file())

    def test_totals_equal_the_full_scan_of_pages_3_to_745(self) -> None:
        areas = sum(len(csv_rows(d / "homogeneous_areas.csv")) for d in self.directories())
        bands = sum(len(csv_rows(d / "value_bands.csv")) for d in self.directories())
        self.assertEqual((areas, bands), (9092, 2987))  # 9,093 areas minus the quarantined Tultitlan row

    def test_every_municipality_has_only_its_own_code_and_passes_v1_to_v4(self) -> None:
        for directory in self.directories():
            summary = json.loads((directory / "validation_summary.json").read_text(encoding="utf-8"))
            self.assertEqual(summary["municipality_code"], directory.name[:3])
            self.assertEqual(sorted(summary["checks"]), ["V1", "V2", "V3", "V4"], directory.name)
            self.assertTrue(all(c["passed"] for c in summary["checks"].values()), directory.name)
            for name in ("homogeneous_areas.csv", "value_bands.csv"):
                self.assertEqual({r["municipality_code"] for r in csv_rows(directory / name)} - {directory.name[:3]}, set())

    def test_the_tultitlan_exception_is_in_its_report_and_never_in_the_csv(self) -> None:
        directory = self.root / "008-tultitlan"
        areas = csv_rows(directory / "homogeneous_areas.csv")
        self.assertNotIn(("01", "060"), {(r["zone"], r["cod"]) for r in areas})
        self.assertTrue(all(r["value_per_m2"] != "0.0" and float(r["value_per_m2"]) > 0 for r in areas))
        report = (directory / "validation_report.md").read_text(encoding="utf-8")
        self.assertIn("pág. 31", report)
        self.assertIn("COD 060", report)
        for other in self.directories():
            if other.name != "008-tultitlan":
                self.assertIn("- Ninguna.", (other / "validation_report.md").read_text(encoding="utf-8").split("## Registros en cuarentena")[1])

    def test_municipalities_without_value_bands_get_a_header_only_file(self) -> None:
        text = (self.root / "011-atlautla" / "value_bands.csv").read_text(encoding="utf-8")
        self.assertEqual(text.strip().splitlines(), [",".join(bl.BAND_HEADER)])

    def test_cuautitlan_csv_files_are_byte_identical_to_the_pilot_files(self) -> None:
        for name in ("homogeneous_areas.csv", "value_bands.csv"):
            self.assertEqual((self.root / "001-cuautitlan" / name).read_bytes(), (COMMITTED / name).read_bytes(), name)

    def test_index_lists_125_rows(self) -> None:
        index = (self.root / "README.md").read_text(encoding="utf-8")
        self.assertEqual(sum(1 for ln in index.splitlines() if ln.startswith("| ") and ln[2:5].isdigit()), 125)

    def test_a_single_municipality_by_code_detects_its_pages_and_equals_the_all_run(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            for query in ("124", "SAN JOSE DEL RINCON"):
                out = Path(tmp) / query.replace(" ", "_")
                code, _, err = run_main("--pdf", str(REAL_PDF), "--municipality", query, "--out", str(out),
                                             "--extracted-on", WHEN, "--pipeline-version", VERSION)
                self.assertEqual((code, err), (0, ""))
                for name in FILES:
                    self.assertEqual((out / name).read_bytes(), (self.root / "124-san-jose-del-rincon" / name).read_bytes(), name)

    def test_first_and_last_override_the_detected_range(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "luvianos"
            code, _, err = run_main("--pdf", str(REAL_PDF), "--municipality", "LUVIANOS", "--first", "715", "--last", "717",
                                         "--out", str(out), "--extracted-on", WHEN, "--pipeline-version", VERSION)
            self.assertEqual((code, err), (0, ""))
            for name in FILES:
                self.assertEqual((out / name).read_bytes(), (self.root / "123-luvianos" / name).read_bytes(), name)

    def test_a_wrong_range_aborts_without_files(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "x"
            code, _, err = run_main("--pdf", str(REAL_PDF), "--municipality", "LUVIANOS", "--first", "3", "--last", "8",
                                         "--out", str(out))
            self.assertEqual(code, 1)
            self.assertFalse(out.exists())


if __name__ == "__main__":
    unittest.main()
