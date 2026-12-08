"""Tests for build_land_values.py (fixtures: PDF pages 3-8, no PDF needed unless stated)."""

from __future__ import annotations

import csv
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import build_land_values as bl  # noqa: E402
import validate_land_values as vv  # noqa: E402

FIXTURES = Path(__file__).resolve().parent / "fixtures"
REPO = Path(__file__).resolve().parents[2]
CATALOG = REPO / "data/catalogs/2027/municipalities.csv"
FAKE_SHA = "0" * 64
PAGES = {p: (FIXTURES / f"pdf_page_{p:03d}_layout.txt").read_text(encoding="utf-8") for p in range(3, 9)}
REAL_PDF = next((p for p in bl.DEFAULT_PDFS if p.exists()), None)
COMMITTED = REPO / "data/land_values/2027/001-cuautitlan"
WHEN = "2026-12-04"
VERSION = "abc1234"

AREA_HEADER = [
    "municipality_code", "zone", "cod", "area_type", "blocks", "frontage_m", "depth_m",
    "lot_area_m2", "value_per_m2", "source_page", "source_line", "spill", "pdf_sha256",
]
BAND_HEADER = [
    "municipality_code", "zone", "street_name", "cod", "blocks", "value_per_m2",
    "source_page", "source_line", "spill", "pdf_sha256",
]


def build(pages=None, exceptions=(), municipality="CUAUTITLAN"):
    return bl.build(
        PAGES if pages is None else pages, FAKE_SHA, municipality, "001", list(exceptions), first=3, last=8
    )


def read_rows(path: Path) -> list[dict[str, str]]:
    with path.open(encoding="utf-8", newline="") as handle:
        return list(csv.DictReader(handle))


class CuautitlanCountsTest(unittest.TestCase):
    def test_counts_equal_the_earlier_scan(self) -> None:
        result = build()
        self.assertEqual((len(result.areas), len(result.bands)), (81, 9))
        self.assertEqual(result.quarantined, [])
        self.assertEqual(result.rejected_count, 19)  # Coyotepec rows below the page-8 marker

    def test_all_checks_pass_with_the_three_published_multi_zone_warnings(self) -> None:
        result = build()
        self.assertEqual([c.code for c in result.checks], ["V1", "V2", "V3", "V4"])
        self.assertTrue(all(c.passed for c in result.checks))
        v4 = result.checks[3]
        self.assertEqual(len(v4.warnings), 3)
        self.assertTrue(all("multi-zone area COD" in w and "criterio: pendiente" in w for w in v4.warnings))

    def test_municipality_code_comes_from_the_catalog_not_the_page_marker(self) -> None:
        self.assertEqual(bl.municipality_code("CUAUTITLAN", CATALOG), "001")
        with self.assertRaises(bl.BuildAborted):
            bl.municipality_code("NO EXISTE", CATALOG)


class ContextPageTest(unittest.TestCase):
    """PDF page 715 starts with manzana lines of the previous municipality (Valle de Chalco Solidaridad)
    and changes to Luvianos in the middle of the page: Luvianos needs page 714 as parsing context."""

    PAGES_714_715 = {n: (FIXTURES / f"pdf_page_{n:03d}_layout.txt").read_text(encoding="utf-8") for n in (714, 715)}

    def luvianos(self, pages):
        return bl.build(pages, FAKE_SHA, "LUVIANOS", "123", [], first=715, last=715)

    def test_without_the_previous_page_the_top_lines_belong_to_no_row(self) -> None:
        with self.assertRaises(bl.BuildAborted) as caught:
            self.luvianos({715: self.PAGES_714_715[715]})
        self.assertTrue(any(e.startswith("V3:") and "continuation line with no record above" in e for e in caught.exception.errors))

    def test_with_the_previous_page_as_context_only_the_range_is_checked_and_counted(self) -> None:
        result = self.luvianos(self.PAGES_714_715)
        self.assertEqual((result.first, result.last), (715, 715))
        v3 = next(c for c in result.checks if c.code == "V3")
        self.assertEqual(v3.details["pages_checked"], 1)  # page 714 is context, not part of the range
        self.assertTrue(all(r.page == 715 for r in [*result.areas, *result.bands]))
        self.assertEqual(result.rejected_count, 2)  # the two Valle de Chalco rows above the marker, none from page 714
        self.assertEqual(result.shared_pages, (715,))
        self.assertEqual(result.rejected_example, "VALLE DE CHALCO SOLIDARIDAD, pág. 715")


class SharedPagesTest(unittest.TestCase):
    def test_cuautitlan_shares_only_its_last_page(self) -> None:
        result = build()
        self.assertEqual(result.shared_pages, (8,))
        self.assertEqual(result.rejected_example, "COYOTEPEC, pág. 8")

    def test_readme_names_the_shared_pages_and_the_regeneration_command(self) -> None:
        text = bl.readme_md(build(), VERSION, WHEN)
        self.assertIn("la pág. 8 cambia de municipio a mitad de página", text)
        self.assertIn("python3 -I data-pipeline/build_land_values.py --municipality 001", text)

    def test_readme_says_when_the_decree_prints_no_value_bands(self) -> None:
        import dataclasses

        none = dataclasses.replace(build(), bands=[])
        self.assertIn("no tiene bandas de valor", bl.readme_md(none, VERSION, WHEN))
        self.assertNotIn("no tiene bandas de valor", bl.readme_md(build(), VERSION, WHEN))

    def test_report_gives_an_example_of_the_rows_left_out(self) -> None:
        text = bl.report_md(build(), VERSION, WHEN)
        self.assertIn("19 registros de otros municipios", text)
        self.assertIn("COYOTEPEC, pág. 8", text)


class OutputFilesTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.tmp = tempfile.TemporaryDirectory()
        cls.out = Path(cls.tmp.name) / "cuautitlan"
        bl.write_outputs(build(), cls.out, VERSION, WHEN)

    @classmethod
    def tearDownClass(cls) -> None:
        cls.tmp.cleanup()

    def test_files_and_headers(self) -> None:
        self.assertEqual(
            sorted(p.name for p in self.out.iterdir()),
            ["README.md", "homogeneous_areas.csv", "validation_report.md", "validation_summary.json", "value_bands.csv"],
        )
        for name, header in (("homogeneous_areas.csv", AREA_HEADER), ("value_bands.csv", BAND_HEADER)):
            with (self.out / name).open(encoding="utf-8", newline="") as handle:
                self.assertEqual(next(csv.reader(handle)), header)

    def test_row_counts(self) -> None:
        self.assertEqual(len(read_rows(self.out / "homogeneous_areas.csv")), 81)
        self.assertEqual(len(read_rows(self.out / "value_bands.csv")), 9)

    def test_control_record_cuautitlan_zone_01_cod_004(self) -> None:
        row = next(r for r in read_rows(self.out / "homogeneous_areas.csv") if (r["zone"], r["cod"]) == ("01", "004"))
        self.assertEqual(row["municipality_code"], "001")
        self.assertEqual(
            (row["area_type"], row["frontage_m"], row["depth_m"], row["lot_area_m2"], row["value_per_m2"]),
            ("H3", "7", "15", "105", "3263.00"),
        )
        self.assertEqual((row["source_page"], row["source_line"], row["spill"]), ("3", "8", ""))
        self.assertEqual(len(row["blocks"].split("|")), 35)
        self.assertTrue(row["blocks"].startswith("019|022|023|"))  # printed order, not sorted
        self.assertEqual(row["pdf_sha256"], FAKE_SHA)

    def test_bands_keep_street_as_published_and_have_no_invented_columns(self) -> None:
        rows = read_rows(self.out / "value_bands.csv")
        first = next(r for r in rows if r["cod"] == "306")
        self.assertEqual(first["street_name"], "AVENIDA DE LOS FRESNOS")  # spaces collapsed
        self.assertEqual(first["value_per_m2"], "3411.00")
        self.assertNotIn("band_side", rows[0])
        self.assertNotIn("street_key", rows[0])

    def test_values_are_plain_decimals(self) -> None:
        for row in read_rows(self.out / "homogeneous_areas.csv"):
            for column in ("frontage_m", "depth_m", "lot_area_m2", "value_per_m2"):
                self.assertNotIn(",", row[column])

    def test_rows_are_sorted_deterministically(self) -> None:
        areas = read_rows(self.out / "homogeneous_areas.csv")
        keys = [(r["zone"], r["cod"], int(r["source_page"]), int(r["source_line"])) for r in areas]
        self.assertEqual(keys, sorted(keys))
        bands = read_rows(self.out / "value_bands.csv")
        keys = [(r["zone"], r["cod"], int(r["source_page"]), int(r["source_line"])) for r in bands]
        self.assertEqual(keys, sorted(keys))

    def test_utf8_lf_only(self) -> None:
        for path in self.out.iterdir():
            data = path.read_bytes()
            data.decode("utf-8")
            self.assertNotIn(b"\r", data, path.name)
            self.assertTrue(data.endswith(b"\n"), path.name)

    def test_rerun_is_byte_identical(self) -> None:
        with tempfile.TemporaryDirectory() as other:
            again = Path(other) / "cuautitlan"
            bl.write_outputs(build(), again, VERSION, WHEN)
            for path in sorted(self.out.iterdir()):
                self.assertEqual(path.read_bytes(), (again / path.name).read_bytes(), path.name)

    def test_summary_has_v1_to_v4_and_no_v5(self) -> None:
        summary = json.loads((self.out / "validation_summary.json").read_text(encoding="utf-8"))
        self.assertEqual(sorted(summary["checks"]), ["V1", "V2", "V3", "V4"])
        self.assertTrue(all(c["passed"] for c in summary["checks"].values()))
        self.assertEqual(summary["checks"]["V4"]["details"]["warnings"], 3)
        self.assertEqual(summary["pipeline_version"], VERSION)
        self.assertEqual((summary["areas"], summary["bands"]), (81, 9))

    def test_report_lists_exact_warnings_and_marks_v5_pending(self) -> None:
        report = (self.out / "validation_report.md").read_text(encoding="utf-8")
        for warning in build().checks[3].warnings:
            self.assertIn(warning, report)
        self.assertRegex(report, r"V5.*PENDIENTE")

    def test_readme_provenance(self) -> None:
        readme = (self.out / "README.md").read_text(encoding="utf-8")
        for fragment in (FAKE_SHA, VERSION, WHEN, "Decreto 386", "3", "criterio: pendiente de valuador certificado"):
            self.assertIn(fragment, readme)


class V5SectionTest(unittest.TestCase):
    """The generator never runs V5: it quotes the summary that v5_sample.py wrote, if there is one."""

    PASSED = {"municipality_code": "001", "sampled": 5, "differences": 0, "passed": True, "seed": 20261208}

    def test_without_a_summary_the_report_still_says_pending(self) -> None:
        self.assertRegex(bl.report_md(build(), VERSION, WHEN, v5=None), r"V5.*PENDIENTE")

    def test_a_passed_summary_is_quoted_with_its_seed_and_counts(self) -> None:
        report = bl.report_md(build(), VERSION, WHEN, v5=self.PASSED)
        self.assertRegex(report, r"V5.*APROBADA")
        self.assertNotIn("PENDIENTE", report)
        for fragment in ("5", "0 diferencias", "20261208", "modelo de IA"):
            self.assertIn(fragment, report)

    def test_a_summary_with_differences_is_reported_as_failed(self) -> None:
        report = bl.report_md(build(), VERSION, WHEN, v5={**self.PASSED, "differences": 2, "passed": False})
        self.assertRegex(report, r"V5.*FALLÓ")
        self.assertIn("2 diferencias", report)

    def test_the_readme_validation_section_follows_the_summary(self) -> None:
        self.assertIn("V5 pendiente", bl.readme_md(build(), VERSION, WHEN, v5=None))
        readme = bl.readme_md(build(), VERSION, WHEN, v5=self.PASSED)
        self.assertNotIn("V5 pendiente", readme)
        self.assertIn("V1-V5 aprobadas", readme)

    def test_load_v5_reads_the_file_by_municipality_code(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            self.assertIsNone(bl.load_v5(directory))
            (directory / "summary.json").write_text(json.dumps([self.PASSED]), encoding="utf-8")
            self.assertEqual(self.PASSED, bl.load_v5(directory)["001"])


class AbortTest(unittest.TestCase):
    def assertAborts(self, pages, fragment: str, **kwargs) -> bl.BuildAborted:
        with self.assertRaises(bl.BuildAborted) as caught:
            build(pages, **kwargs)
        self.assertTrue(any(fragment in e for e in caught.exception.errors), caught.exception.errors)
        return caught.exception

    def test_v2_error_aborts(self) -> None:
        pages = dict(PAGES)
        pages[3] = PAGES[3].replace("105 3,263.00", "106 3,263.00", 1)
        self.assertAborts(pages, "V2")

    def test_v4_error_aborts(self) -> None:
        # COD 004 printed again in zone 02 (page 4) with another value: different val_m2 across zonas.
        pages = dict(PAGES)
        line = next(ln for ln in PAGES[4].splitlines() if " 004 " in ln and "3,263.00" in ln)
        pages[4] = PAGES[4].replace(line, line.replace("3,263.00", "3,999.00"), 1)
        self.assertAborts(pages, "V4")

    def test_v1_error_aborts(self) -> None:
        pages = dict(PAGES)
        pages[3] = PAGES[3].replace("105 3,263.00", "105 0.0", 1)
        self.assertAborts(pages, "V1")

    def test_abort_writes_no_files(self) -> None:
        pages = dict(PAGES)
        pages[3] = PAGES[3].replace("105 3,263.00", "106 3,263.00", 1)
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "cuautitlan"
            with self.assertRaises(bl.BuildAborted):
                bl.write_outputs(build(pages), out, VERSION, WHEN)
            self.assertFalse(out.exists())

    def test_nothing_extracted_aborts(self) -> None:
        with self.assertRaises(bl.BuildAborted):
            build(municipality="TEPOTZOTLAN")


class QuarantineTest(unittest.TestCase):
    def test_documented_exception_row_is_quarantined_and_listed_not_written(self) -> None:
        pages = dict(PAGES)
        line = next(ln for ln in PAGES[3].splitlines() if " 008 " in ln and ln.lstrip().startswith("01"))
        price = line.split()[-1]
        pages[3] = PAGES[3].replace(line, line.rstrip()[: -len(price)] + "0.0", 1)
        exception = vv.SourceException(
            pdf_page=3, municipio="CUAUTITLAN", zona="01", cod="008", record_kind="area", field="val_m2",
            published_value="0.0", treatment="quarantine", verified_on="2026-12-04", evidence="synthetic test",
        )
        result = build(pages, [exception])
        self.assertEqual((len(result.areas), len(result.quarantined)), (80, 1))
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "c"
            bl.write_outputs(result, out, VERSION, WHEN)
            self.assertNotIn("008", [r["cod"] for r in read_rows(out / "homogeneous_areas.csv")])
            self.assertIn("COD 008", (out / "validation_report.md").read_text(encoding="utf-8"))


@unittest.skipUnless(REAL_PDF, "decree PDF not available")
class RealPdfTest(unittest.TestCase):
    def test_committed_csv_files_are_reproduced_from_the_pdf(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "cuautitlan"
            self.assertEqual(bl.main(["--pdf", str(REAL_PDF), "--municipality", "001", "--out", str(out)]), 0)
            for name in ("homogeneous_areas.csv", "value_bands.csv"):  # README/report/summary carry date and commit
                self.assertEqual((out / name).read_bytes(), (COMMITTED / name).read_bytes(), name)

    def test_wrong_pdf_hash_aborts_without_files(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            fake = Path(tmp) / "other.pdf"
            fake.write_bytes(b"%PDF-1.4 not the decree")
            out = Path(tmp) / "out"
            self.assertEqual(bl.main(["--pdf", str(fake), "--municipality", "001", "--out", str(out)]), 1)
            self.assertFalse(out.exists())


if __name__ == "__main__":
    unittest.main()
