"""Tests for extract_municipality (fixtures: PDF pages 3-9, no PDF needed)."""

from __future__ import annotations

import sys
import unittest
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import extract_land_values as ev  # noqa: E402

FIXTURES = Path(__file__).resolve().parent / "fixtures"
FAKE_SHA = "0" * 64
PAGES = {p: (FIXTURES / f"pdf_page_{p:03d}_layout.txt").read_text(encoding="utf-8") for p in range(3, 10)}

# Areas per page above the page-8 marker, and bands, measured on the fixtures.
CUAUTITLAN_AREAS_BY_PAGE = {3: 14, 4: 13, 5: 14, 6: 16, 7: 16, 8: 8}
CUAUTITLAN_BANDS_BY_PAGE = {3: 4, 4: 4, 7: 1}


class ExtractMunicipalityTest(unittest.TestCase):
    def setUp(self) -> None:
        self.result = ev.extract_municipality(PAGES, "CUAUTITLAN", FAKE_SHA)

    def test_area_counts_per_page_and_total(self) -> None:
        by_page: dict[int, int] = {}
        for a in self.result.areas:
            by_page[a.page] = by_page.get(a.page, 0) + 1
        self.assertEqual(by_page, CUAUTITLAN_AREAS_BY_PAGE)
        self.assertEqual(len(self.result.areas), 81)

    def test_band_counts_per_page_and_total(self) -> None:
        by_page: dict[int, int] = {}
        for b in self.result.bands:
            by_page[b.page] = by_page.get(b.page, 0) + 1
        self.assertEqual(by_page, CUAUTITLAN_BANDS_BY_PAGE)
        self.assertEqual(len(self.result.bands), 9)

    def test_only_the_requested_municipality_is_returned(self) -> None:
        self.assertTrue(all(r.municipio == "CUAUTITLAN" for r in [*self.result.areas, *self.result.bands]))

    def test_records_of_other_municipalities_are_flagged_not_dropped_silently(self) -> None:
        rejected = self.result.rejected
        self.assertEqual({r.municipio for r in rejected}, {"COYOTEPEC"})
        self.assertEqual(len(rejected), 1 + 18 + 7 + 14)  # page 8 below marker (areas+bands) + page 9
        self.assertIn(8, {r.page for r in rejected})
        self.assertIn(9, {r.page for r in rejected})

    def test_every_record_is_accounted_for(self) -> None:
        total = sum(len(ev.parse_pages({p: PAGES[p]}, FAKE_SHA)) for p in PAGES)
        self.assertEqual(len(self.result.areas) + len(self.result.bands) + len(self.result.rejected), total)

    def test_coyotepec_extraction_has_code_002_on_every_record(self) -> None:
        coy = ev.extract_municipality(PAGES, "COYOTEPEC", FAKE_SHA)
        self.assertEqual({r.municipio_code for r in [*coy.areas, *coy.bands]}, {"002"})
        self.assertEqual(coy.areas[0].cod, "001")
        self.assertEqual(coy.areas[0].val_m2, Decimal("1552.00"))

    def test_accepts_an_iterable_of_page_text_pairs(self) -> None:
        pairs = [(p, PAGES[p]) for p in (3, 4)]
        result = ev.extract_municipality(pairs, "CUAUTITLAN", FAKE_SHA)
        self.assertEqual((len(result.areas), len(result.bands), result.rejected), (27, 8, []))

    def test_unknown_municipality_returns_nothing_and_rejects_everything(self) -> None:
        result = ev.extract_municipality({3: PAGES[3]}, "TEPOTZOTLAN", FAKE_SHA)
        self.assertEqual((result.areas, result.bands), ([], []))
        self.assertEqual(len(result.rejected), 18)


class PdfHelperTest(unittest.TestCase):
    def test_pdf_pages_reads_all_pages_with_one_pdftotext_call(self) -> None:
        from types import SimpleNamespace
        from unittest import mock

        done = SimpleNamespace(stdout="t3\f" + "t4\f" + "t5\f")
        with mock.patch.object(ev.subprocess, "run", return_value=done) as run:
            pages = ev.read_pdf_pages(Path("d.pdf"), 3, 5)
        self.assertEqual(pages, {3: "t3\f", 4: "t4\f", 5: "t5\f"})
        self.assertEqual(run.call_count, 1)
        self.assertEqual(run.call_args.args[0][:5], ["pdftotext", "-f", "3", "-l", "5"])


REAL_PDF = Path("/mnt/c/0_ia_projects/project_1/sesiones/sesion_1/insumos/dic022.pdf")


@unittest.skipUnless(REAL_PDF.exists(), "official PDF not available")
class RealPdfTest(unittest.TestCase):
    def test_real_pdf_matches_fixtures_for_cuautitlan(self) -> None:
        sha = ev.sha256_file(REAL_PDF)
        result = ev.extract_municipality(ev.read_pdf_pages(REAL_PDF, 3, 9), "CUAUTITLAN", sha)
        self.assertEqual((len(result.areas), len(result.bands)), (81, 9))
        self.assertTrue(sha.startswith("98dffb15"))


if __name__ == "__main__":
    unittest.main()
