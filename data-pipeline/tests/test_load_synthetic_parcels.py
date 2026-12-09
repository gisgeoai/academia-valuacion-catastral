"""Tests for the file validation of load_synthetic_parcels.py (standard library only, no database).

Run from the repository root:  python3 -m unittest discover -s data-pipeline/tests -v
"""

import copy
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import load_synthetic_parcels as ls  # noqa: E402

SYNTHETIC = ls.REPO / ls.SYNTHETIC_DIR
PARCELS = ls.read_json(SYNTHETIC / ls.PARCELS_FILE)
RESULTS = ls.read_json(SYNTHETIC / ls.RESULTS_FILE)


def documents() -> tuple[dict, dict]:
    return copy.deepcopy(PARCELS), copy.deepcopy(RESULTS)


def parcel(key: str, parcels_doc: dict) -> dict:
    return next(p for p in parcels_doc["parcels"] if p["synthetic_key"] == key)


def problems_after(change) -> list[str]:
    parcels_doc, results_doc = documents()
    change(parcels_doc, results_doc)
    return ls.validate_documents(parcels_doc, results_doc)


class PublishedFilesTest(unittest.TestCase):
    def test_versioned_files_are_valid(self):
        self.assertEqual(ls.validate_documents(*documents()), [])
        self.assertEqual(ls.validate_all(SYNTHETIC), len(PARCELS["parcels"]))

    def test_rules_match_the_generator(self):
        import generate_synthetic_parcels as gen

        self.assertEqual(ls.POSITIONS, set(gen.POSITIONS))
        self.assertEqual(ls.GRADES, set(gen.GRADES))
        self.assertEqual(ls.SCHEMA_VERSION, gen.SCHEMA_VERSION)
        self.assertEqual(ls.FISCAL_YEAR, gen.FISCAL_YEAR)


class PairingTest(unittest.TestCase):
    def test_results_out_of_order_are_refused(self):
        found = problems_after(lambda p, r: r["results"].reverse())
        self.assertTrue(any("does not match" in message for message in found))

    def test_a_missing_result_is_refused(self):
        found = problems_after(lambda p, r: r["results"].pop())
        self.assertTrue(any("does not match" in message for message in found))

    def test_a_result_of_another_recipe_is_refused(self):
        def change(p, r):
            r["results"][0]["recipe"] = "otra-receta"

        self.assertTrue(any("does not match" in message for message in problems_after(change)))

    def test_repeated_keys_are_refused(self):
        def change(p, r):
            p["parcels"][1]["synthetic_key"] = p["parcels"][0]["synthetic_key"]

        self.assertTrue(any("repeated synthetic_key" in message for message in problems_after(change)))

    def test_engine_version_must_be_semver(self):
        def change(p, r):
            r["engine_version"] = "dev"

        self.assertTrue(any("engine_version" in message for message in problems_after(change)))

    def test_fiscal_year_must_match(self):
        def change(p, r):
            p["fiscal_year"] = 2026

        self.assertTrue(any("fiscal_year" in message for message in problems_after(change)))


class ParcelTest(unittest.TestCase):
    def setUp(self):
        self.parcels_doc, _ = documents()
        self.first = self.parcels_doc["parcels"][0]

    def test_a_real_looking_key_is_refused(self):
        self.first["synthetic_key"] = "0150470070000000"
        self.assertTrue(any("SYN-" in m for m in ls.validate_parcel(self.first)))

    def test_difficulty_is_one_to_five(self):
        for value in (0, 6, "3", True):
            self.first["difficulty"] = value
            self.assertTrue(ls.validate_parcel(self.first), value)

    def test_position_and_shape_are_closed_lists(self):
        self.first["land"]["position"] = "esquina"
        self.first["land"]["shape"] = "triangular"
        found = ls.validate_parcel(self.first)
        self.assertTrue(any("position" in m for m in found))
        self.assertTrue(any("shape" in m for m in found))

    def test_measures_keep_two_decimals_as_strings(self):
        for value in ("200", "200.0", 200.0, "-1.00"):
            self.first["land"]["area_m2"] = value
            self.assertTrue(ls.validate_parcel(self.first), value)

    def test_an_inscribed_area_goes_only_with_an_irregular_shape(self):
        self.first["land"]["inscribed_area_m2"] = "150.00"
        self.assertTrue(any("irregular" in m for m in ls.validate_parcel(self.first)))
        self.first["land"]["shape"] = "irregular"
        self.assertEqual(ls.validate_parcel(self.first), [])
        del self.first["land"]["inscribed_area_m2"]
        self.assertTrue(any("irregular" in m for m in ls.validate_parcel(self.first)))

    def test_inscribed_and_usable_areas_stay_below_the_surface(self):
        self.first["land"]["shape"] = "irregular"
        self.first["land"]["inscribed_area_m2"] = self.first["land"]["area_m2"]
        self.assertTrue(any("inscribed_area_m2" in m for m in ls.validate_parcel(self.first)))
        self.first["land"]["inscribed_area_m2"] = "1.00"
        self.first["land"]["usable_area_m2"] = self.first["land"]["area_m2"]
        self.assertTrue(any("usable_area_m2" in m for m in ls.validate_parcel(self.first)))

    def test_a_total_restriction_has_zero_usable_area(self):
        self.first["land"]["usable_area_m2"] = "0.00"
        self.assertEqual(ls.validate_parcel(self.first), [])

    def test_unknown_land_fields_are_refused(self):
        self.first["land"]["slope_percent"] = "3.00"
        self.assertTrue(any("unknown" in m for m in ls.validate_parcel(self.first)))

    def test_a_band_needs_the_main_access(self):
        self.first["location"]["band_code"] = "300"
        self.assertTrue(any("band_code" in m for m in ls.validate_parcel(self.first)))
        self.first["location"]["main_access_street"] = "AVENIDA INSURGENTES"
        self.assertEqual(ls.validate_parcel(self.first), [])

    def test_a_new_block_has_no_band(self):
        self.first["location"]["main_access_street"] = "AVENIDA INSURGENTES"
        self.first["location"]["band_code"] = "300"
        self.first["location"]["new_block_containing_area"] = "043"
        self.assertTrue(any("new_block" in m for m in ls.validate_parcel(self.first)))

    def test_codes_keep_their_digits(self):
        self.first["location"]["zone"] = "4"
        self.first["location"]["block"] = "70"
        self.first["location"]["municipality_code"] = 15
        self.assertEqual(len(ls.validate_parcel(self.first)), 3)


class BuildingTest(unittest.TestCase):
    def setUp(self):
        parcels_doc, _ = documents()
        self.with_building = next(p for p in parcels_doc["parcels"] if p["buildings"])
        self.building = self.with_building["buildings"][0]

    def found(self) -> list[str]:
        return ls.validate_parcel(self.with_building)

    def test_the_fields_are_exactly_the_engine_inputs(self):
        self.building["class"] = "B"
        self.assertTrue(self.found())

    def test_typology_unit_and_grade_are_published_values(self):
        self.building.update(typology="Habitacional", unit="m2", conservation="Bueno")
        self.assertEqual(len(self.found()), 3)

    def test_age_and_levels_are_whole_numbers(self):
        self.building.update(age_years=-1, levels=0)
        self.assertEqual(len(self.found()), 2)
        self.building.update(age_years=2.5, levels=True)
        self.assertEqual(len(self.found()), 2)

    def test_quantity_is_positive(self):
        self.building["quantity"] = "0.00"
        self.assertTrue(any("quantity" in m for m in self.found()))


class LoadTest(unittest.TestCase):
    def test_an_unsafe_role_never_reaches_psql(self):
        with self.assertRaises(ls.SyntheticError):
            ls.load('academia"; DROP SCHEMA synthetic; --')

    def test_check_only_does_not_open_a_connection(self):
        self.assertEqual(ls.main(["--check-only"]), 0)


if __name__ == "__main__":
    unittest.main()
