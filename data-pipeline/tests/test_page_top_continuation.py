"""Tests for manzana lists that continue a band row across a page break.

In Decree 386 a table box can overflow onto the next page: the page then starts with manzana-only
lines (PDF pages 16, 44 and 715) that continue the LAST row of the previous page. Those lines were
attached to no record, so manzanas were lost. Expected counts below were read from the page images
(pages 15/16, 43/44, 714/715), not from parser output. Page 714 also prints one token ('713') under
the last row, which the image shows is the 13th token of the third continuation line on page 715.
Fixtures are `pdftotext -layout` text of public pages.
"""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import extract_land_values as ev  # noqa: E402

FIXTURES = Path(__file__).resolve().parent / "fixtures"
SHA = "0" * 64


def pages(*numbers: int) -> dict[int, str]:
    return {n: (FIXTURES / f"pdf_page_{n:03d}_layout.txt").read_text(encoding="utf-8") for n in numbers}


def band(records: list, page: int, zona: str, cod: str) -> ev.BandRecord:
    found = [r for r in records if isinstance(r, ev.BandRecord) and (r.page, r.zona, r.cod) == (page, zona, cod)]
    assert len(found) == 1, found
    return found[0]


class PageTopContinuationTest(unittest.TestCase):
    def test_page_16_list_continues_melchor_ocampo_band_302(self) -> None:
        records = ev.parse_pages(pages(15, 16), SHA)
        row = band(records, 15, "01", "302")
        self.assertEqual(len(row.manzanas), 13 + 11)
        self.assertEqual(row.manzanas[13:], tuple("049 148 155 157 159 168 170 171 177 178 250".split()))
        self.assertEqual(row.spill, ((16, 9),))

    def test_page_44_list_continues_chalco_band_346(self) -> None:
        records = ev.parse_pages(pages(43, 44), SHA)
        row = band(records, 43, "03", "346")
        self.assertEqual(len(row.manzanas), 13 + 7)
        self.assertEqual(row.manzanas[13:], tuple("212 213 229 232 276 284 300".split()))
        self.assertEqual(row.spill, ((44, 12),))

    def test_page_715_lists_continue_valle_de_chalco_band_356(self) -> None:
        records = ev.parse_pages(pages(714, 715), SHA)
        row = band(records, 714, "10", "356")
        self.assertEqual(len(row.manzanas), 13 + 13 + 13 + 12)
        self.assertNotIn("713", row.manzanas)  # invisible previous-page number printed under the row
        self.assertEqual(row.manzanas[-1], "715")
        self.assertEqual(row.spill, ((715, 12), (715, 13), (715, 14)))
        self.assertEqual(row.municipio, "VALLE DE CHALCO SOLIDARIDAD")

    def test_a_page_without_tables_never_continues_the_previous_one(self) -> None:
        previous = " 01     001 002      001   H 1    10    20    200   100.00\n"
        construction = "TABLA DE VALORES UNITARIOS DE CONSTRUCCIONES\n  HA1   BAJA   M2   $ 1,475.00\n   722\n"
        records = ev.parse_pages({721: previous, 722: construction}, SHA)
        self.assertEqual(records[0].manzanas, ("001", "002"))

    def test_no_record_is_added_or_dropped(self) -> None:
        before = ev.parse_pages(pages(15, 16), SHA)
        self.assertEqual(sum(isinstance(r, ev.AreaRecord) for r in before), 9 + 7)
        self.assertEqual(sum(isinstance(r, ev.BandRecord) for r in before), 5 + 11)

    def test_list_after_a_table_header_is_not_attached_to_the_previous_page(self) -> None:
        previous = " 01     001 002      001   H 1    10    20    200   100.00\n"
        current = "Á R E A   H O M O G É N E A\nZONA MANZANAS  COD\n        500 501\n"
        records = ev.parse_pages({1: previous, 2: current}, SHA)
        self.assertEqual(records[0].manzanas, ("001", "002"))
        self.assertEqual(records[0].spill, ())

    def test_first_page_orphan_has_nothing_to_attach_to(self) -> None:
        records = ev.parse_pages({1: "        500 501\n 01     001      001   H 1    10    20    200   100.00\n"}, SHA)
        self.assertEqual(records[0].manzanas, ("001",))


if __name__ == "__main__":
    unittest.main()
