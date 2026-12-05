"""Tests for an area record whose box is split across a page break.

In Decree 386 an area box can overflow onto the next page. The next page then repeats the
"ÁREA HOMOGÉNEA" title and header and prints the same zone, COD and values with the rest of the
manzanas, as its very first record (PDF pages 13/14 Huehuetoca, 52/53 Chalco, 398/399 La Paz). The
images show one record, not two. Expected counts were read from the page images: Huehuetoca COD 027
has 5 lines of 19 manzanas on p13 and 6 lines of 19 plus 3 on p14.
Fixtures are `pdftotext -layout` text of public pages.
"""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import extract_land_values as ev  # noqa: E402
import validate_land_values as vv  # noqa: E402

FIXTURES = Path(__file__).resolve().parent / "fixtures"
SHA = "0" * 64


def pages(*numbers: int) -> dict[int, str]:
    return {n: (FIXTURES / f"pdf_page_{n:03d}_layout.txt").read_text(encoding="utf-8") for n in numbers}


def areas_of(records: list) -> list[ev.AreaRecord]:
    return [r for r in records if isinstance(r, ev.AreaRecord)]


def only(records: list, municipio: str, zona: str, cod: str) -> ev.AreaRecord:
    found = [a for a in areas_of(records) if (a.municipio, a.zona, a.cod) == (municipio, zona, cod)]
    assert len(found) == 1, found
    return found[0]


TITLE = "Á R E A   H O M O G É N E A\nZONA MANZANAS  COD  Tipo\n"
BAND_TITLE = "B A N D A   D E   V A L O R\n"


def area_row(zona: str, manzanas: str, cod: str = "027", values: str = "H 3  12  16  192  2,244.00") -> str:
    return f" {zona}     {manzanas}      {cod}   {values}\n"


def two_pages(first: str, second: str) -> list:
    return ev.parse_pages({1: "HUEHUETOCA\n" + first, 2: "HUEHUETOCA\n" + second}, SHA)


class PageSplitMergeTest(unittest.TestCase):
    def test_huehuetoca_027_is_one_record_with_both_pieces(self) -> None:
        records = ev.parse_pages(pages(13, 14), SHA)
        merged = only(records, "HUEHUETOCA", "08", "027")
        self.assertEqual(len(merged.manzanas), 95 + 117)
        self.assertEqual(merged.manzanas[:1], ("018",))
        self.assertEqual(merged.manzanas[94:96], ("400", "465"))
        self.assertEqual(merged.manzanas[-3:], ("745", "754", "758"))
        self.assertEqual((merged.page, merged.line), (13, 62))
        self.assertEqual(merged.spill, ((14, 8),))

    def test_la_paz_020_is_one_record(self) -> None:
        records = ev.parse_pages(pages(398, 399), SHA)
        merged = only(records, "LA PAZ", "02", "020")
        self.assertEqual(len(merged.manzanas), 228 + 259)
        self.assertEqual((merged.page, merged.line, merged.spill), (398, 56, ((399, 11),)))
        self.assertIn("210", merged.manzanas)

    def test_chalco_031_is_one_record(self) -> None:
        records = ev.parse_pages(pages(52, 53), SHA)
        merged = only(records, "CHALCO", "70", "031")
        self.assertEqual(len(merged.manzanas), 95 + 50)
        self.assertEqual(merged.spill, ((53, 11),))

    def test_following_records_of_the_second_page_are_untouched(self) -> None:
        records = ev.parse_pages(pages(13, 14), SHA)
        on_14 = [a for a in areas_of(records) if a.page == 14]
        self.assertEqual([a.cod for a in on_14], ["028", "029", "041", "044", "046", "063", "064", "065"])
        self.assertEqual(sum(isinstance(r, ev.BandRecord) for r in records if r.page == 14), 4)

    def test_no_manzana_is_lost_or_duplicated(self) -> None:
        records = ev.parse_pages(pages(13, 14), SHA)
        alone = [ev.parse_pages({n: pages(n)[n]}, SHA) for n in (13, 14)]
        self.assertEqual(
            sum(len(r.manzanas) for r in records),
            sum(len(r.manzanas) for part in alone for r in part),
        )

    def test_validators_accept_the_merged_pages(self) -> None:
        records = ev.parse_pages(pages(13, 14), SHA)
        areas, bands = areas_of(records), [r for r in records if isinstance(r, ev.BandRecord)]
        for page, text in pages(13, 14).items():
            self.assertEqual(vv.check_v3(text, page, areas, bands), [], page)
        errors = vv.check_v4(areas, bands).errors
        self.assertFalse([e for e in errors if "COD 027" in e], errors)


class PageSplitMergeIsConservativeTest(unittest.TestCase):
    def test_same_record_at_page_top_merges(self) -> None:
        records = two_pages(TITLE + area_row("08", "001 002"), TITLE + area_row("08", "003 004"))
        self.assertEqual(len(areas_of(records)), 1)
        self.assertEqual(areas_of(records)[0].manzanas, ("001", "002", "003", "004"))

    def test_different_values_are_never_merged(self) -> None:
        other = "H 3  12  16  192  2,300.00"
        records = two_pages(TITLE + area_row("08", "001"), TITLE + area_row("08", "003", values=other))
        self.assertEqual(len(areas_of(records)), 2)

    def test_different_zone_or_cod_is_never_merged(self) -> None:
        for second in (area_row("09", "003"), area_row("08", "003", cod="028")):
            records = two_pages(TITLE + area_row("08", "001"), TITLE + second)
            self.assertEqual(len(areas_of(records)), 2, second)

    def test_overlapping_manzanas_are_not_merged(self) -> None:
        records = two_pages(TITLE + area_row("08", "001 002"), TITLE + area_row("08", "002 003"))
        self.assertEqual(len(areas_of(records)), 2)

    def test_only_the_first_record_of_the_next_page_can_be_a_second_piece(self) -> None:
        other = area_row("08", "050", cod="030")
        records = two_pages(TITLE + area_row("08", "001"), TITLE + other + TITLE + area_row("08", "003"))
        self.assertEqual(len(areas_of(records)), 3)

    def test_a_band_first_on_the_page_blocks_the_merge(self) -> None:
        band = "CALLE   HIDALGO     08    003     302      3,364.00\n"
        records = two_pages(
            TITLE + area_row("08", "001"), BAND_TITLE + band + TITLE + area_row("08", "003")
        )
        self.assertEqual(len(areas_of(records)), 2)

    def test_a_record_that_is_not_last_on_its_page_is_not_a_first_piece(self) -> None:
        first = TITLE + area_row("08", "001") + TITLE + area_row("08", "100", cod="030")
        records = two_pages(first, TITLE + area_row("08", "003"))
        self.assertEqual(len(areas_of(records)), 3)

    def test_a_repeat_on_the_same_page_is_not_merged(self) -> None:
        records = ev.parse_pages({1: "HUEHUETOCA\n" + TITLE + area_row("08", "001") + TITLE + area_row("08", "003")}, SHA)
        self.assertEqual(len(areas_of(records)), 2)

    def test_later_pieces_keep_every_spill_line(self) -> None:
        third = "HUEHUETOCA\n        005 006\n"
        records = ev.parse_pages(
            {
                1: "HUEHUETOCA\n" + TITLE + area_row("08", "001"),
                2: "HUEHUETOCA\n" + TITLE + area_row("08", "003"),
                3: third,
            },
            SHA,
        )
        # page 3 has no table: nothing is attached, and the merge of 1 and 2 still happens
        self.assertEqual(areas_of(records)[0].manzanas, ("001", "003"))
        records = ev.parse_pages(
            {
                1: "HUEHUETOCA\n" + TITLE + area_row("08", "001"),
                2: "HUEHUETOCA\n" + TITLE + area_row("08", "003"),
                3: "HUEHUETOCA\n        005 006\n" + TITLE + area_row("08", "100", cod="030"),
            },
            SHA,
        )
        merged = areas_of(records)[0]
        self.assertEqual(merged.manzanas, ("001", "003", "005", "006"))
        self.assertEqual(merged.spill, ((2, 4), (3, 2)))

    def test_three_page_chain_merges_into_one_record(self) -> None:
        records = ev.parse_pages(
            {
                1: "HUEHUETOCA\n" + TITLE + area_row("08", "001"),
                2: "HUEHUETOCA\n" + TITLE + area_row("08", "003"),
                3: "HUEHUETOCA\n" + TITLE + area_row("08", "005"),
            },
            SHA,
        )
        self.assertEqual(len(areas_of(records)), 1)
        self.assertEqual(areas_of(records)[0].manzanas, ("001", "003", "005"))
        self.assertEqual(areas_of(records)[0].spill, ((2, 4), (3, 4)))


if __name__ == "__main__":
    unittest.main()
