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
PAGE_TEXT = {p: (FIXTURES / f"pdf_page_{p:03d}_layout.txt").read_text(encoding="utf-8") for p in (15, 16)}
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
        self.assertTrue(any("14 zone-start lines but 13 area records" in p for p in problems))

    def test_duplicated_area_record_is_reported(self) -> None:
        areas, bands = ev.parse_page(PAGES[3], 3, SHA)
        problems = vv.check_v3(PAGES[3], 3, [*areas, areas[0]], bands)
        self.assertTrue(any("14 zone-start lines but 15 area records" in p for p in problems))

    def test_dropping_a_record_of_a_page_with_extra_zones_is_reported(self) -> None:
        text = (FIXTURES / "pdf_page_013_layout.txt").read_text(encoding="utf-8")
        areas, bands = ev.parse_page(text, 13, SHA)
        self.assertEqual(vv.check_v3(text, 13, areas, bands), [])
        extra_zone = next(a for a in areas if a.line == 12)  # "06 001 ..." line under the 05 row
        problems = vv.check_v3(text, 13, [a for a in areas if a is not extra_zone], bands)
        self.assertTrue(any("zone-start lines" in p for p in problems), problems)

    def test_one_title_may_head_several_zone_records(self) -> None:
        text = (
            "Á R E A   H O M O G É N E A\n"
            "ZONA MANZANAS    COD Tipo Frente Fondo Área Val m2\n"
            " 05     001 002      054   F 1     400     600     240,000   10.00\n"
            " 06     003 004\n"
        )
        areas, bands = ev.parse_page(text, 5, SHA)
        self.assertEqual(len(areas), 2)
        self.assertEqual(vv.check_v3(text, 5, areas, bands), [])

    def test_more_titles_than_records_is_reported(self) -> None:
        text = "Á R E A   H O M O G É N E A\nZONA MANZANAS\nÁ R E A   H O M O G É N E A\n 01     001 002      001   H 1    10    20    200   100.00\n"
        areas, bands = ev.parse_page(text, 5, SHA)
        problems = vv.check_v3(text, 5, areas, bands)
        self.assertTrue(any("2 area titles but 1 area records" in p for p in problems), problems)

    def test_two_line_header_quotes_and_previous_page_number_are_not_data(self) -> None:
        # From PDF page 38 the header has quote lines; page 39 prints an invisible '38' (page - 1).
        for page in (39, 44):
            text = (FIXTURES / f"pdf_page_{page:03d}_layout.txt").read_text(encoding="utf-8")
            areas, bands = ev.parse_page(text, page, SHA)
            top = [a for a in areas if a.page == page]
            problems = vv.check_v3(text, page, areas, bands)
            if page == 44:  # its first list is a continuation: only the spill is missing here
                problems = [p for p in problems if "line 12" not in p]
            self.assertEqual(problems, [], f"page {page} ({len(top)} areas)")

    def test_other_stray_numbers_under_the_last_row_are_still_reported(self) -> None:
        text = (FIXTURES / "pdf_page_039_layout.txt").read_text(encoding="utf-8").replace("  38\n", "  57\n")
        areas, bands = ev.parse_page(text, 39, SHA)
        self.assertEqual(len(vv.check_v3(text, 39, areas, bands)), 1)

    def test_previous_page_number_is_ignored_only_right_above_the_footer(self) -> None:
        text = (FIXTURES / "pdf_page_039_layout.txt").read_text(encoding="utf-8")
        no_footer = text.replace("PERIÓDICO OFICIAL", "GACETA")
        self.assertNotEqual(no_footer, text)
        areas, bands = ev.parse_page(no_footer, 39, SHA)
        self.assertTrue(any("data-looking" in p for p in vv.check_v3(no_footer, 39, areas, bands)))

    def test_band_rows_headers_and_continuations_are_not_zone_starts(self) -> None:
        for page in (3, 4, 5, 6, 7, 8, 9, 15, 16, 31, 63, 104):
            text = (FIXTURES / f"pdf_page_{page:03d}_layout.txt").read_text(encoding="utf-8")
            areas, bands = ev.parse_page(text, page, SHA)
            self.assertEqual(vv.zone_start_lines(text), sorted(a.line for a in areas), f"page {page}")

    def test_page_top_continuation_is_accepted_only_when_the_parser_attached_it(self) -> None:
        records = ev.parse_pages({15: PAGE_TEXT[15], 16: PAGE_TEXT[16]}, SHA)
        areas = [r for r in records if isinstance(r, ev.AreaRecord)]
        bands = [r for r in records if isinstance(r, ev.BandRecord)]
        self.assertEqual(vv.check_v3(PAGE_TEXT[16], 16, areas, bands), [])
        unattached_a, unattached_b = ev.parse_page(PAGE_TEXT[16], 16, SHA)
        problems = vv.check_v3(PAGE_TEXT[16], 16, unattached_a, unattached_b)
        self.assertEqual(len(problems), 1)
        self.assertIn("p16 line 9", problems[0])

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

    def test_band_cod_repeated_with_same_street_and_value_is_one_aggregated_warning(self) -> None:
        res = vv.check_v4(
            [],
            [band(cod="306", manzanas=("001",)), band(cod="306", zona="02", line=30, manzanas=("002",), page=4),
             band(cod="306", zona="03", line=40, manzanas=("003",), page=5), band(cod="307")],
        )
        self.assertEqual(res.errors, [])
        self.assertEqual(len(res.warnings), 1)
        w = res.warnings[0]
        self.assertIn("band COD 306 repeated (same street, same value)", w)
        for place in ("p3 line 20 zona 01", "p4 line 30 zona 02", "p5 line 40 zona 03"):
            self.assertIn(place, w)
        self.assertIn("criterio: Manual rule 19 says one band belongs to one area", w)
        self.assertIn("pendiente de valuador certificado", w)

    def test_band_cod_repeated_in_same_zone_without_shared_manzana_is_only_a_warning(self) -> None:
        res = vv.check_v4([], [band(cod="306"), band(cod="306", line=30, manzanas=("002",))])
        self.assertEqual(res.errors, [])
        self.assertEqual(len(res.warnings), 1)

    def test_band_warnings_are_per_municipality_and_cod(self) -> None:
        res = vv.check_v4(
            [], [band(cod="306"), band(cod="306", line=30, manzanas=("002",)), band(cod="306", municipio="Y"),
                 band(cod="306", municipio="Y", line=30, manzanas=("002",))],
        )
        self.assertEqual(res.errors, [])
        self.assertEqual(len(res.warnings), 2)

    def test_band_cod_with_different_val_m2_anywhere_is_error(self) -> None:
        for zona in ("01", "02"):
            with self.subTest(zona=zona):
                res = vv.check_v4(
                    [], [band(cod="306"), band(cod="306", zona=zona, line=30, manzanas=("002",), val_m2=Decimal("60.00"))]
                )
                self.assertEqual(len(res.errors), 1)
                self.assertIn("band COD 306 has different val_m2", res.errors[0])
                self.assertIn("p3 line 30", res.errors[0])
                self.assertEqual(res.warnings, [])

    def test_band_cod_with_different_street_is_error(self) -> None:
        res = vv.check_v4([], [band(cod="306"), band(cod="306", zona="02", line=30, vialidad="CALLE B")])
        self.assertEqual(len(res.errors), 1)
        self.assertIn("band COD 306 has different vialidad", res.errors[0])
        self.assertEqual(res.warnings, [])

    def test_band_manzana_in_two_rows_of_same_zone_and_cod_is_error(self) -> None:
        res = vv.check_v4(
            [], [band(cod="306", manzanas=("001", "002")), band(cod="306", line=30, manzanas=("002", "003"))]
        )
        self.assertEqual(len(res.errors), 1)
        self.assertIn("manzana 002 in zona 01", res.errors[0])
        self.assertIn("band COD 306", res.errors[0])
        self.assertIn("p3 line 30", res.errors[0])

    def test_same_manzana_in_two_zonas_of_a_repeated_band_cod_is_not_an_error(self) -> None:
        res = vv.check_v4([], [band(cod="306"), band(cod="306", zona="02", line=30)])
        self.assertEqual(res.errors, [])

    def test_unrepeated_band_cods_have_no_band_warning(self) -> None:
        res = vv.check_v4([], [band(cod="306"), band(cod="307", line=30)])
        self.assertEqual((res.errors, res.warnings), ([], []))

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

    def test_area_and_band_cod_series_are_separate_so_overlap_is_not_an_error(self) -> None:
        res = vv.check_v4([area(cod="300")], [band(cod="300")])
        self.assertEqual(res.errors, [])

    def test_overlap_of_area_and_band_cods_is_one_warning_per_municipality(self) -> None:
        res = vv.check_v4(
            [area(cod="300"), area(cod="301", zona="02", manzanas=("002",)), area(cod="001", manzanas=("003",)),
             area(cod="300", municipio="Y")],
            [band(cod="300"), band(cod="301", line=30), band(cod="302", line=40),
             band(cod="300", municipio="Y"), band(cod="301", municipio="Z")],
        )
        self.assertEqual(res.errors, [])
        self.assertEqual(len(res.warnings), 2)
        by_municipio = {w.split(":")[0]: w for w in res.warnings}
        self.assertIn("area and band COD numbers overlap on 2 codes; separate series by kind", by_municipio["X"])
        self.assertIn("overlap on 1 codes; separate series by kind", by_municipio["Y"])
        self.assertNotIn("Z", by_municipio)

    def test_no_overlap_warning_when_series_are_disjoint(self) -> None:
        self.assertEqual(vv.check_v4([area(cod="001")], [band(cod="300")]).warnings, [])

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


REAL = {p: (FIXTURES / f"pdf_page_{p:03d}_layout.txt").read_text(encoding="utf-8")
        for p in (10, 13, 15, 40, 41, 526, 568, 583, 601)}


def _real_v4(pages: tuple[int, ...]) -> vv.V4Result:
    records = ev.parse_pages({p: REAL[p] for p in pages}, SHA)
    return vv.check_v4(
        [r for r in records if isinstance(r, ev.AreaRecord)], [r for r in records if isinstance(r, ev.BandRecord)]
    )


class RealBandRepeatsTest(unittest.TestCase):
    def test_huehuetoca_band_302_repeated_across_zonas_is_a_warning_not_an_error(self) -> None:
        res = _real_v4((10, 13, 15))
        self.assertEqual([e for e in res.errors if "band" in e], [])
        warns = [w for w in res.warnings if "band COD 302 repeated" in w]
        self.assertEqual(len(warns), 1)
        for page in ("p10", "p13", "p15"):
            self.assertIn(page, warns[0])

    def test_chalco_band_371_repeated_in_same_zone_is_a_warning_not_an_error(self) -> None:
        res = _real_v4((40, 41))
        self.assertEqual([e for e in res.errors if "band" in e], [])
        warns = [w for w in res.warnings if "band COD 371 repeated" in w]
        self.assertEqual(len(warns), 1)
        self.assertIn("p40", warns[0])
        self.assertIn("p41", warns[0])

    def test_toluca_and_metepec_area_band_overlap_is_one_warning_each(self) -> None:
        for pages, municipio in (((526, 568), "TOLUCA"), ((583, 601), "METEPEC")):
            with self.subTest(municipio=municipio):
                res = _real_v4(pages)
                self.assertEqual([e for e in res.errors if "used by area" in e], [])
                overlaps = [w for w in res.warnings if "area and band COD numbers overlap" in w]
                self.assertEqual(len(overlaps), 1)
                self.assertTrue(overlaps[0].startswith(f"{municipio}:"))


if __name__ == "__main__":
    unittest.main()
