"""Tests for generate_synthetic_parcels.py (standard library only, no database).

Run from the repository root:  python3 -m unittest discover -s data-pipeline/tests -v
"""

import contextlib
import io
import sys
import unittest
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import generate_synthetic_parcels as gen  # noqa: E402

TABLES = gen.load_tables()
DOCUMENT = gen.generate(TABLES)
PARCELS = DOCUMENT["parcels"]
UNPUBLISHED_ACCESS = {"new_block", "block_off_table"}
RECIPES = {recipe.slug: recipe for recipe in gen.RECIPES}


class CommittedFile(unittest.TestCase):
    def test_parcels_json_is_up_to_date(self):
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(gen.main(["--check"]), 0, "run data-pipeline/generate_synthetic_parcels.py")

    def test_same_seed_same_text(self):
        self.assertEqual(gen.render(gen.generate(TABLES)), gen.render(DOCUMENT))

    def test_another_seed_lands_elsewhere(self):
        self.assertNotEqual(gen.render(gen.generate(TABLES, seed=1)), gen.render(DOCUMENT))


class Recipes(unittest.TestCase):
    def test_one_parcel_per_recipe_with_a_fictitious_key(self):
        self.assertEqual(len(PARCELS), len(gen.RECIPES))
        self.assertEqual(len(RECIPES), len(gen.RECIPES), "recipe slugs must be unique")
        keys = [p["synthetic_key"] for p in PARCELS]
        self.assertEqual(len(set(keys)), len(keys))
        for key in keys:
            self.assertRegex(key, r"^SYN-[A-Z0-9]+(-[A-Z0-9]+)*$")

    def test_every_position_and_grade_is_known_to_the_engine(self):
        for parcel in PARCELS:
            self.assertIn(parcel["land"]["position"], gen.POSITIONS)
            self.assertIn(parcel["land"]["shape"], ("regular", "irregular"))
            for building in parcel["buildings"]:
                self.assertIn(building["conservation"], gen.GRADES)

    def test_difficulty_runs_from_one_to_five(self):
        self.assertEqual({p["difficulty"] for p in PARCELS}, {1, 2, 3, 4, 5})


class Location(unittest.TestCase):
    def test_published_blocks_belong_to_the_declared_area(self):
        for parcel in PARCELS:
            loc = parcel["location"]
            key = (loc["municipality_code"], loc["zone"], loc["block"])
            area = TABLES.area_of_block.get(key)
            if RECIPES[parcel["recipe"]].access in UNPUBLISHED_ACCESS:
                self.assertIsNone(area, f"{parcel['synthetic_key']} needs an unpublished block")
            else:
                self.assertIsNotNone(area, parcel["synthetic_key"])
                self.assertEqual(area.code, loc["area_code"])

    def test_declared_streets_are_printed_as_published(self):
        for parcel in PARCELS:
            loc = parcel["location"]
            street = loc["main_access_street"]
            if street is None or street == gen.STREET_WITHOUT_BAND:
                continue
            bands = TABLES.bands_of_block[(loc["municipality_code"], loc["zone"], loc["block"])]
            self.assertIn(street, {band.street for band in bands}, parcel["synthetic_key"])

    def test_the_fictitious_street_is_on_no_band(self):
        streets = {gen.normalize_street(band.street) for band in TABLES.bands}
        self.assertNotIn(gen.normalize_street(gen.STREET_WITHOUT_BAND), streets)

    def test_no_two_parcels_share_a_published_block(self):
        blocks = [
            (p["location"]["municipality_code"], p["location"]["zone"], p["location"]["block"])
            for p in PARCELS
            if RECIPES[p["recipe"]].access not in UNPUBLISHED_ACCESS
        ]
        self.assertEqual(len(set(blocks)), len(blocks))

    def test_normalize_street_matches_the_engine(self):
        self.assertEqual(gen.normalize_street("  calle  Heriberto  Enríquez "), "CALLE HERIBERTO ENRIQUEZ")


class Measurements(unittest.TestCase):
    def test_measurements_are_positive_with_two_decimals(self):
        for parcel in PARCELS:
            land = parcel["land"]
            for name in ("frontage_m", "depth_m", "area_m2"):
                value = Decimal(land[name])
                self.assertGreater(value, 0)
                self.assertEqual(value.as_tuple().exponent, -2)
            for building in parcel["buildings"]:
                self.assertGreater(Decimal(building["quantity"]), 0)
                self.assertGreaterEqual(building["levels"], 1)
                self.assertGreaterEqual(building["age_years"], 0)

    def test_inscribed_and_usable_areas_are_smaller_than_the_surface(self):
        for parcel in PARCELS:
            land = parcel["land"]
            surface = Decimal(land["area_m2"])
            for name in ("inscribed_area_m2", "usable_area_m2"):
                if name in land:
                    self.assertLess(Decimal(land[name]), surface, parcel["synthetic_key"])
            self.assertEqual("inscribed_area_m2" in land, land["shape"] == "irregular")

    def test_buildings_are_measured_in_their_published_unit(self):
        for parcel in PARCELS:
            for building in parcel["buildings"]:
                self.assertEqual(building["unit"], TABLES.typologies[building["typology"]].unit)

    def test_only_its_own_recipe_uses_a_typology_without_useful_life(self):
        for parcel in PARCELS:
            codes = {b["typology"] for b in parcel["buildings"]}
            uses = bool(codes & gen.TYPOLOGIES_WITHOUT_USEFUL_LIFE)
            self.assertEqual(uses, parcel["expected_outcome"] == "tipologia-sin-vida-util", parcel["synthetic_key"])

    def test_profiles_and_ranges(self):
        with self.assertRaises(ValueError):
            gen.land_inputs("unknown", TABLES.areas[0], gen.random.Random(0))
        self.assertEqual(gen.between(gen.random.Random(0), "1.50", "1.50"), Decimal("1.50"))


if __name__ == "__main__":
    unittest.main()
