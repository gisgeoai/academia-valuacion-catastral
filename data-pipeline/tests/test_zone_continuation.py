"""Tests for rows whose COD/Tipo/values are printed once for several zones.

In the Decree 386 layout a record can list more than one zone under a single COD: the line with the
values carries the first zone, and the next lines start with another 2-digit zone and only manzanas
(PDF pages 13, 63 and 104; see the page images). Those lines used to be read as a data row, which
corrupted `area_type` (e.g. '014015'). Fixtures are `pdftotext -layout` text of those pages (public).

Expected values below were read from the visible columns of each page, not from parser output.
"""

from __future__ import annotations

import sys
import unittest
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import extract_land_values as ev  # noqa: E402
import validate_land_values as vl  # noqa: E402

FIXTURES = Path(__file__).resolve().parent / "fixtures"
FAKE_SHA = "0" * 64


def span(first: int, last: int) -> list[str]:
    return [f"{n:03d}" for n in range(first, last + 1)]


def parse(page: int) -> list[ev.AreaRecord]:
    text = (FIXTURES / f"pdf_page_{page:03d}_layout.txt").read_text(encoding="utf-8")
    areas, _ = ev.parse_page(text, page, FAKE_SHA)
    return areas


def find(areas: list[ev.AreaRecord], zona: str, cod: str) -> ev.AreaRecord:
    return next(a for a in areas if a.zona == zona and a.cod == cod)


class SharedRowTest(unittest.TestCase):
    def assert_shared_row(
        self,
        record: ev.AreaRecord,
        area_type: str,
        frente: str,
        fondo: str,
        area: str,
        val_m2: str,
        manzanas: list[str],
    ) -> None:
        self.assertEqual(record.area_type, area_type)
        self.assertRegex(record.area_type, r"^[A-Z][1-9]$")
        self.assertRegex(record.cod, r"^\d{3}$")
        self.assertEqual((record.frente, record.fondo), (Decimal(frente), Decimal(fondo)))
        self.assertEqual(record.area, Decimal(area))
        # independent arithmetic check on the printed columns
        self.assertEqual(Decimal(frente) * Decimal(fondo), Decimal(area))
        self.assertEqual(record.val_m2, Decimal(val_m2))
        self.assertEqual(list(record.manzanas), manzanas)

    def test_page_13_zone_06_shares_cod_057_with_zone_05(self) -> None:
        areas = parse(13)
        self.assert_shared_row(
            find(areas, "05", "057"), "A4", "200", "500", "100000", "21.50",
            span(1, 6) + span(15, 19),
        )
        self.assert_shared_row(
            find(areas, "06", "057"), "A4", "200", "500", "100000", "21.50",
            span(1, 26) + span(28, 35),
        )

    def test_page_63_zone_06_shares_cod_022_with_zone_05(self) -> None:
        areas = parse(63)
        self.assert_shared_row(find(areas, "05", "022"), "A4", "150", "200", "30000", "17.85", span(225, 228))
        self.assert_shared_row(find(areas, "06", "022"), "A4", "150", "200", "30000", "17.85", span(1, 32))

    def test_page_104_zones_18_and_20_share_cod_036(self) -> None:
        areas = parse(104)
        self.assert_shared_row(
            find(areas, "17", "036"), "A4", "100", "100", "10000", "15.44", span(5, 8) + ["018"]
        )
        self.assert_shared_row(
            find(areas, "18", "036"), "A4", "100", "100", "10000", "15.44",
            span(7, 14) + ["016"] + span(26, 29) + ["031", "033"],
        )
        self.assert_shared_row(find(areas, "19", "036"), "A4", "100", "100", "10000", "15.44", span(1, 10))
        self.assert_shared_row(
            find(areas, "20", "036"), "A4", "100", "100", "10000", "15.44",
            span(1, 6) + span(18, 22) + ["026"],
        )

    def test_one_record_per_title_plus_one_per_extra_zone(self) -> None:
        # (page, area titles printed, extra zone lines)
        for page, titles, extra_zones in ((13, 11, 1), (63, 12, 1), (104, 15, 2)):
            with self.subTest(page=page):
                self.assertEqual(len(parse(page)), titles + extra_zones)

    def test_pages_pass_v1_and_v2(self) -> None:
        for page in (13, 63, 104):
            with self.subTest(page=page):
                areas = parse(page)
                self.assertEqual(vl.check_v1(areas, []), [])
                self.assertEqual(vl.check_v2(areas), [])

    def test_short_zone_line_is_not_dropped(self) -> None:
        text = (
            " TEST\n"
            "ZONA MANZANAS    COD Tipo Frente Fondo Área Val m2\n"
            " 05     001 002   010   H 1    10    20     200    5.00\n"
            " 06     003 004\n"
            "        005\n"
        )
        areas, _ = ev.parse_page(text, 1, FAKE_SHA)
        self.assertEqual([(a.zona, a.cod, a.area_type, a.manzanas) for a in areas], [
            ("05", "010", "H1", ("001", "002")),
            ("06", "010", "H1", ("003", "004", "005")),
        ])

    def test_zone_line_after_a_header_is_not_attached_to_the_previous_row(self) -> None:
        text = (
            " TEST\n"
            " 05     001 002   010   H 1    10    20     200    5.00\n"
            "                 Á R E A   H O M O G É N E A\n"
            " 06     003 004 005 006 007 008 009 010\n"
        )
        areas, _ = ev.parse_page(text, 1, FAKE_SHA)
        self.assertEqual([a.zona for a in areas], ["05"])


if __name__ == "__main__":
    unittest.main()
