"""Tests for finding the pages of each municipality in the decree and mapping it to the catalog.

Fixtures are `pdftotext -layout` text of public pages 3-10 (Cuautitlan, Coyotepec and the start of
Huehuetoca, which begins in the middle of page 10) plus small synthetic pages.
"""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import build_land_values as bl  # noqa: E402
import extract_land_values as ev  # noqa: E402

FIXTURES = Path(__file__).resolve().parent / "fixtures"
CATALOG = Path(__file__).resolve().parents[2] / "data/catalogs/2027/municipalities.csv"
PAGES = {p: (FIXTURES / f"pdf_page_{p:03d}_layout.txt").read_text(encoding="utf-8") for p in range(3, 11)}


def synthetic(name: str, cod: str = "001") -> str:
    return (
        f"      Miércoles 2 de diciembre de 2026\n\n {name}\n"
        "                    Á R E A     H O M O G É N E A\n"
        "ZONA MANZANAS                          COD Tipo Frente   Fondo    Área     Val m2\n"
        f" 01     001 002 003                    {cod}   H 1     10      20      200    100.00\n"
    )


class DetectRangesTest(unittest.TestCase):
    def test_pages_3_to_10_give_three_municipalities_sharing_boundary_pages(self) -> None:
        self.assertEqual(
            ev.detect_ranges(PAGES),
            [
                ev.MunicipalityRange("CUAUTITLAN", 3, 8),
                ev.MunicipalityRange("COYOTEPEC", 8, 10),
                ev.MunicipalityRange("HUEHUETOCA", 10, 10),
            ],
        )

    def test_a_boundary_on_a_page_break_does_not_share_a_page(self) -> None:
        pages = {3: synthetic("ALFA"), 4: synthetic("ALFA", "002"), 5: synthetic("BETA"), 6: synthetic("BETA", "002")}
        self.assertEqual(
            ev.detect_ranges(pages), [ev.MunicipalityRange("ALFA", 3, 4), ev.MunicipalityRange("BETA", 5, 6)]
        )

    def test_pages_without_tables_are_not_municipalities(self) -> None:
        pages = {3: synthetic("ALFA"), 4: "      Miércoles\n\n TRANSITORIOS\n\n texto del artículo 1\n"}
        self.assertEqual(ev.detect_ranges(pages), [ev.MunicipalityRange("ALFA", 3, 3)])

    def test_a_municipality_that_returns_after_another_is_reported(self) -> None:
        pages = {3: synthetic("ALFA"), 4: synthetic("BETA"), 5: synthetic("ALFA", "002")}
        with self.assertRaises(ValueError) as caught:
            ev.detect_ranges(pages)
        self.assertIn("ALFA", str(caught.exception))

    def test_context_page_is_the_previous_page_unless_it_is_the_first_table_page(self) -> None:
        self.assertIsNone(bl.context_page(3))
        self.assertEqual(bl.context_page(8), 7)
        self.assertEqual(bl.context_page(715), 714)


class NameResolutionTest(unittest.TestCase):
    def setUp(self) -> None:
        self.catalog = bl.load_catalog(CATALOG)

    def code(self, query: str) -> str:
        return bl.resolve_municipality(query, self.catalog).code

    def test_normalize_drops_accents_case_and_repeated_spaces(self) -> None:
        self.assertEqual(bl.normalize_name("SAN JOSÉ  DEL RINCÓN"), "SAN JOSE DEL RINCON")
        self.assertEqual(bl.normalize_name(" Cuautitlán  Izcalli "), "CUAUTITLAN IZCALLI")

    def test_resolve_by_cadastral_code(self) -> None:
        self.assertEqual(self.code("123"), "123")
        self.assertEqual(bl.resolve_municipality("001", self.catalog).name, "CUAUTITLAN")

    def test_resolve_by_name_as_printed_in_the_decree_or_in_the_reglamento(self) -> None:
        self.assertEqual(self.code("CUAUTITLAN"), "001")
        self.assertEqual(self.code("SAN JOSE DEL RINCON"), "124")  # decree, no accent
        self.assertEqual(self.code("SAN JOSÉ  DEL RINCÓN"), "124")  # reglamento, accents and double space
        self.assertEqual(self.code("NAUCALPAN DE JUAREZ"), "098")

    def test_resolve_by_inegi_name_and_the_corrected_izcalli(self) -> None:
        self.assertEqual(self.code("Cuautitlán Izcalli"), "121")
        self.assertEqual(self.code("cuautitlan izcalli"), "121")
        self.assertEqual(self.code("Acambay de Ruíz Castañeda"), "023")

    def test_the_reglamento_misprint_does_not_resolve(self) -> None:
        with self.assertRaises(bl.BuildAborted):
            bl.resolve_municipality("CUAUTITLAN ZCALLI", self.catalog)

    def test_unknown_or_empty_queries_abort(self) -> None:
        for query in ("999", "NO EXISTE", ""):
            with self.assertRaises(bl.BuildAborted, msg=query):
                bl.resolve_municipality(query, self.catalog)

    def test_directory_names(self) -> None:
        self.assertEqual(bl.municipality_dir_name("001", "CUAUTITLAN"), "001-cuautitlan")
        self.assertEqual(bl.municipality_dir_name("124", "SAN JOSÉ  DEL RINCÓN"), "124-san-jose-del-rincon")
        self.assertEqual(bl.municipality_dir_name("121", "CUAUTITLAN IZCALLI"), "121-cuautitlan-izcalli")

    def test_legacy_function_still_returns_the_code_for_a_printed_name(self) -> None:
        self.assertEqual(bl.municipality_code("CUAUTITLAN", CATALOG), "001")
        self.assertEqual(bl.municipality_code("SAN JOSE DEL RINCON", CATALOG), "124")


class PlanTest(unittest.TestCase):
    def setUp(self) -> None:
        self.catalog = bl.load_catalog(CATALOG)

    def test_plan_maps_each_detected_range_to_one_catalog_municipality(self) -> None:
        planned, missing = bl.plan_municipalities(ev.detect_ranges(PAGES), self.catalog)
        self.assertEqual([(p.code, p.printed_name, p.first, p.last) for p in planned],
                         [("001", "CUAUTITLAN", 3, 8), ("002", "COYOTEPEC", 8, 10), ("003", "HUEHUETOCA", 10, 10)])
        self.assertEqual(len(missing), 122)

    def test_a_name_missing_from_the_catalog_aborts(self) -> None:
        with self.assertRaises(bl.BuildAborted) as caught:
            bl.plan_municipalities([ev.MunicipalityRange("ALFA", 3, 4)], self.catalog)
        self.assertIn("ALFA", str(caught.exception))

    def test_two_ranges_for_one_catalog_municipality_abort(self) -> None:
        ranges = [ev.MunicipalityRange("CUAUTITLAN", 3, 4), ev.MunicipalityRange("Cuautitlán", 5, 6)]
        with self.assertRaises(bl.BuildAborted):
            bl.plan_municipalities(ranges, self.catalog)


if __name__ == "__main__":
    unittest.main()
