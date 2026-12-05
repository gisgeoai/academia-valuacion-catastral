"""Tests for validate_land_values.py: pure V1-V4 checks (problem lists; empty = pass)."""

from __future__ import annotations

import sys
import unittest
from dataclasses import replace
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import extract_land_values as ev  # noqa: E402
import validate_land_values as vv  # noqa: E402

FIXTURES = Path(__file__).resolve().parent / "fixtures"
SHA = "0" * 64
PAGES = {p: (FIXTURES / f"pdf_page_{p:03d}_layout.txt").read_text(encoding="utf-8") for p in range(3, 10)}


def area(**kw) -> ev.AreaRecord:
    base = dict(
        municipio="X", zona="01", manzanas=("001",), cod="001", area_type="H1",
        frente=Decimal(10), fondo=Decimal(20), area=Decimal(200), val_m2=Decimal("100.00"),
        page=3, line=10, pdf_sha256=SHA,
    )
    return ev.AreaRecord(**{**base, **kw})


def band(**kw) -> ev.BandRecord:
    base = dict(
        municipio="X", vialidad="CALLE A", zona="01", manzanas=("001",), cod="300",
        val_m2=Decimal("50.00"), page=3, line=20, pdf_sha256=SHA,
    )
    return ev.BandRecord(**{**base, **kw})


class V1Test(unittest.TestCase):
    def test_valid_records_pass(self) -> None:
        self.assertEqual(vv.check_v1([area()], [band()]), [])

    def test_each_structural_failure_is_reported(self) -> None:
        bad = [
            area(cod="01"), area(zona="1"), area(val_m2=Decimal(0)), area(area_type="HH"),
            area(area_type="H0"), area(manzanas=()), area(manzanas=("12",)),
        ]
        problems = vv.check_v1(bad, [band(cod="3000"), band(val_m2=Decimal(-1)), band(vialidad="")])
        self.assertEqual(len(problems), 10)
        self.assertTrue(all("p3" in p for p in problems))


class V2Test(unittest.TestCase):
    def test_pass_and_fail(self) -> None:
        self.assertEqual(vv.check_v2([area()]), [])
        problems = vv.check_v2([area(area=Decimal(201))])
        self.assertEqual(len(problems), 1)
        self.assertIn("200", problems[0])


class V3Test(unittest.TestCase):
    def check(self, page: int) -> list[str]:
        areas, bands = ev.parse_page(PAGES[page], page, SHA)
        return vv.check_v3(PAGES[page], page, areas, bands)

    def test_fixture_pages_have_matching_counts(self) -> None:
        for page in range(3, 10):
            self.assertEqual(self.check(page), [], f"page {page}")

    def test_missing_area_record_is_reported(self) -> None:
        areas, bands = ev.parse_page(PAGES[3], 3, SHA)
        problems = vv.check_v3(PAGES[3], 3, areas[:-1], bands)
        self.assertTrue(any("14 area titles but 13 area records" in p for p in problems))

    def test_band_title_without_rows_is_reported(self) -> None:
        text = "B A N D A   D E   V A L O R\nZONA MANZANAS   COD   Val m2\n\n"
        problems = vv.check_v3(text, 5, [], [])
        self.assertTrue(any("band title" in p for p in problems))

    def test_silently_dropped_data_line_is_reported(self) -> None:
        text = (
            " 01     019 022      004   H 3     7     15     105 -\n"  # val '-': no regex matches
            " 01     020 034      005   H 4    10     25     250   3,010.00\n"
        )
        areas, bands = ev.parse_page(text, 5, SHA)
        self.assertEqual(len(areas), 1)  # the parser dropped line 1 silently
        problems = vv.check_v3(text, 5, areas, bands)
        dropped = [p for p in problems if "no record" in p]
        self.assertEqual(len(dropped), 1)
        self.assertIn("p5 line 1", dropped[0])

    def test_dash_in_cod_is_caught_by_v1_not_dropped(self) -> None:
        areas, _ = ev.parse_page(" 01     019 022      -   H 3     7     15     105 3,263.00\n", 5, SHA)
        self.assertEqual(len(vv.check_v1(areas, [])), 1)

    def test_orphan_continuation_is_reported(self) -> None:
        problems = vv.check_v3("        360 361 362\n      5\n", 5, [], [])
        self.assertTrue(any("line 1" in p for p in problems))


class V4Test(unittest.TestCase):
    def test_unique_codes_pass(self) -> None:
        res = vv.check_v4([area(cod="001"), area(cod="002", zona="02")], [band()])
        self.assertEqual((res.errors, res.warnings), ([], []))

    def test_rule_a_same_zone_and_cod_twice_is_error(self) -> None:
        res = vv.check_v4([area(cod="004"), area(cod="004", page=4, manzanas=("002",))], [])
        self.assertEqual(len(res.errors), 1)
        self.assertIn("area COD 004", res.errors[0])
        self.assertIn("zona 01", res.errors[0])
        self.assertIn("p3", res.errors[0])
        self.assertIn("p4", res.errors[0])

    def test_rule_a_applies_to_bands_in_same_zone(self) -> None:
        res = vv.check_v4([], [band(cod="306"), band(cod="306", line=30, manzanas=("002",))])
        self.assertEqual(len(res.errors), 1)
        self.assertIn("band COD 306", res.errors[0])

    def test_band_cod_repeated_in_municipality_is_error_even_across_zonas(self) -> None:
        res = vv.check_v4([], [band(cod="306"), band(cod="306", zona="02", line=30)])
        self.assertEqual(len(res.errors), 1)
        self.assertIn("band COD 306", res.errors[0])

    def test_rule_b_same_cod_different_attributes_across_zonas_is_error(self) -> None:
        for field, other in (
            ("area_type", "H2"), ("frente", Decimal(11)), ("fondo", Decimal(21)),
            ("area", Decimal(201)), ("val_m2", Decimal("101.00")),
        ):
            with self.subTest(field=field):
                res = vv.check_v4(
                    [area(cod="004"), area(cod="004", zona="02", manzanas=("002",), **{field: other})], []
                )
                self.assertEqual(len(res.errors), 1)
                self.assertIn("COD 004", res.errors[0])
                self.assertIn(field, res.errors[0])
                self.assertEqual(res.warnings, [])

    def test_rule_c_manzana_in_two_different_areas_of_same_zone_is_error(self) -> None:
        res = vv.check_v4(
            [area(cod="001", manzanas=("765", "766")), area(cod="002", manzanas=("765",))], []
        )
        self.assertEqual(len(res.errors), 1)
        self.assertIn("manzana 765", res.errors[0])

    def test_rule_c_same_manzana_in_different_zonas_is_fine(self) -> None:
        res = vv.check_v4([area(cod="001", manzanas=("765",)), area(cod="002", zona="02", manzanas=("765",))], [])
        self.assertEqual((res.errors, res.warnings), ([], []))

    def test_rule_c_is_not_double_reported_with_rule_a(self) -> None:
        res = vv.check_v4([area(cod="004"), area(cod="004", page=4)], [])
        self.assertEqual(len(res.errors), 1)

    def test_rule_d_band_cod_equal_to_area_cod_is_error(self) -> None:
        res = vv.check_v4([area(cod="300")], [band(cod="300")])
        self.assertEqual(len(res.errors), 1)
        self.assertIn("COD 300", res.errors[0])
        self.assertIn("p3 line 10", res.errors[0])
        self.assertIn("p3 line 20", res.errors[0])
        self.assertEqual(vv.check_v4([area(cod="001")], [band(cod="300")]).errors, [])
        self.assertEqual(vv.check_v4([area(cod="300")], [band(cod="300", municipio="Y")]).errors, [])

    def test_rule_e_identical_attributes_across_zonas_is_multi_zone_warning(self) -> None:
        res = vv.check_v4(
            [area(cod="004"), area(cod="004", zona="02", manzanas=("002",), page=4),
             area(cod="005", zona="02", manzanas=("003",))],
            [],
        )
        self.assertEqual(res.errors, [])
        self.assertEqual(len(res.warnings), 1)
        self.assertIn("multi-zone area COD 004", res.warnings[0])
        self.assertIn("zonas 01, 02", res.warnings[0])

    def test_rule_f_outliers_are_warnings(self) -> None:
        areas = [area(cod=f"{i:03d}", val_m2=Decimal(100 + i % 3), manzanas=(f"{i:03d}",)) for i in range(1, 30)]
        areas.append(area(cod="999", val_m2=Decimal(100000), manzanas=("999",)))
        res = vv.check_v4(areas, [])
        self.assertEqual(res.errors, [])
        self.assertEqual(len(res.warnings), 1)
        self.assertIn("COD 999", res.warnings[0])
        self.assertEqual(vv.check_v4(areas[:3], []).warnings, [])

    def test_municipalities_are_checked_separately(self) -> None:
        res = vv.check_v4([area(cod="001"), area(cod="001", municipio="Y")], [])
        self.assertEqual((res.errors, res.warnings), ([], []))

    def test_result_is_immutable(self) -> None:
        with self.assertRaises(Exception):
            vv.check_v4([], []).errors = ["x"]  # type: ignore[misc]


class FixturesTest(unittest.TestCase):
    def test_cuautitlan_fixtures_pass_v1_v2_v3(self) -> None:
        res = ev.extract_municipality(PAGES, "CUAUTITLAN", SHA)
        self.assertEqual(vv.check_v1(res.areas, res.bands), [])
        self.assertEqual(vv.check_v2(res.areas), [])

    def test_cuautitlan_v4_has_no_errors_and_three_multi_zone_warnings(self) -> None:
        res = ev.extract_municipality(PAGES, "CUAUTITLAN", SHA)
        v4 = vv.check_v4(res.areas, res.bands)
        self.assertEqual(v4.errors, [])
        self.assertEqual(len(v4.warnings), 3)
        for cod in ("004", "005", "023"):
            self.assertEqual(sum(f"multi-zone area COD {cod}" in w for w in v4.warnings), 1, cod)


if __name__ == "__main__":
    unittest.main()
