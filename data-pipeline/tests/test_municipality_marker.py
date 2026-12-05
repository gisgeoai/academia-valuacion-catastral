"""Tests for the mid-page `MUNICIPIO: X  CODIGO: NNN` marker (fixtures: PDF pages 3-9).

Run from the repository root:  python3 -m unittest discover -s data-pipeline/tests -v
"""

from __future__ import annotations

import sys
import unittest
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import extract_land_values as ev  # noqa: E402

FIXTURES = Path(__file__).resolve().parent / "fixtures"
FAKE_SHA = "0" * 64


def page_text(page: int) -> str:
    return (FIXTURES / f"pdf_page_{page:03d}_layout.txt").read_text(encoding="utf-8")


def parse(page: int) -> tuple[list[ev.AreaRecord], list[ev.BandRecord]]:
    return ev.parse_page(page_text(page), page, FAKE_SHA)


class MarkerSplitsPage8Test(unittest.TestCase):
    def test_marker_line_is_found_in_page_8(self) -> None:
        lines = page_text(8).splitlines()
        marker = lines[33]
        self.assertIn("MUNICIPIO:", marker)
        self.assertEqual(ev.MUNICIPIO_MARKER.search(marker).group("code"), "002")

    def test_page_8_areas_above_the_marker_are_cuautitlan(self) -> None:
        areas, _ = parse(8)
        cuau = [a for a in areas if a.municipio == "CUAUTITLAN"]
        self.assertEqual([a.cod for a in cuau], ["036", "037", "040", "068", "041", "054", "056", "080"])
        self.assertTrue(all(a.line < 34 for a in cuau))

    def test_page_8_areas_below_the_marker_are_coyotepec(self) -> None:
        areas, bands = parse(8)
        coy = [a for a in areas if a.municipio == "COYOTEPEC"]
        self.assertEqual([a.cod for a in coy], ["001"])
        first = coy[0]
        self.assertEqual((first.zona, first.area_type), ("01", "H2"))
        self.assertEqual((first.frente, first.fondo, first.area), (Decimal(10), Decimal(20), Decimal(200)))
        self.assertEqual(first.val_m2, Decimal("1552.00"))
        self.assertEqual(first.municipio_code, "002")
        self.assertTrue(all(a.line > 34 for a in coy))
        self.assertEqual(len(areas), 9)
        self.assertEqual(len(bands), 18)
        self.assertTrue(all(b.municipio == "COYOTEPEC" and b.municipio_code == "002" for b in bands))

    def test_page_8_has_no_cuautitlan_band(self) -> None:
        _, bands = parse(8)
        self.assertEqual([b for b in bands if b.municipio == "CUAUTITLAN"], [])

    def test_coyotepec_first_area_keeps_its_own_manzana_block(self) -> None:
        areas, _ = parse(8)
        first = next(a for a in areas if a.municipio == "COYOTEPEC")
        self.assertEqual(first.manzanas[0], "001")
        self.assertEqual(first.manzanas[-1], "258")

    def test_continuation_does_not_cross_the_marker(self) -> None:
        text = (
            " CUAUTITLAN\n"
            " 08     041                                  080   E 1   50   100   5,000 2,470.00\n"
            "      MUNICIPIO:        COYOTEPEC      CODIGO:      002\n"
            "        360 361 362\n"
        )
        areas, _ = ev.parse_page(text, 8, FAKE_SHA)
        self.assertEqual(areas[0].manzanas, ("041",))

    def test_marker_without_a_valid_code_is_not_a_marker(self) -> None:
        text = "      MUNICIPIO:   COYOTEPEC     CODIGO:   2\n"
        self.assertIsNone(ev.MUNICIPIO_MARKER.search(text))


class PagesWithoutMarkerTest(unittest.TestCase):
    def test_page_3_code_is_none_because_the_first_municipality_has_no_marker(self) -> None:
        areas, bands = parse(3)
        self.assertTrue(all(r.municipio_code is None for r in [*areas, *bands]))

    def test_page_9_is_coyotepec_by_header_but_code_is_none_in_isolation(self) -> None:
        areas, bands = parse(9)
        self.assertEqual({r.municipio for r in [*areas, *bands]}, {"COYOTEPEC"})
        self.assertTrue(all(r.municipio_code is None for r in [*areas, *bands]))

    def test_page_9_inherits_the_code_when_the_previous_state_is_given(self) -> None:
        areas, bands = ev.parse_page(page_text(9), 9, FAKE_SHA, carry=("COYOTEPEC", "002"))
        self.assertEqual({r.municipio_code for r in [*areas, *bands]}, {"002"})

    def test_stale_carry_for_another_municipality_is_ignored(self) -> None:
        areas, _ = ev.parse_page(page_text(9), 9, FAKE_SHA, carry=("CUAUTITLAN", "001"))
        self.assertTrue(all(a.municipio_code is None for a in areas))


class ParsePagesTest(unittest.TestCase):
    def test_parse_pages_carries_the_marker_state_from_page_8_to_page_9(self) -> None:
        records = ev.parse_pages({p: page_text(p) for p in range(3, 10)}, FAKE_SHA)
        p9 = [r for r in records if r.page == 9]
        self.assertTrue(p9)
        self.assertEqual({(r.municipio, r.municipio_code) for r in p9}, {("COYOTEPEC", "002")})
        p8_cuau = [r for r in records if r.page == 8 and r.municipio == "CUAUTITLAN"]
        self.assertEqual({r.municipio_code for r in p8_cuau}, {None})


if __name__ == "__main__":
    unittest.main()
