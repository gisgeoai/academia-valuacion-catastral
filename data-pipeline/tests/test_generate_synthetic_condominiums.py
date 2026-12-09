"""Tests for generate_synthetic_condominiums.py (standard library only, no database).

Run from the repository root:  python3 -m unittest discover -s data-pipeline/tests -v
"""

import contextlib
import io
import sys
import unittest
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import generate_synthetic_condominiums as gen  # noqa: E402
import generate_synthetic_parcels as parcels  # noqa: E402

TABLES = parcels.load_tables()
DOCUMENT = gen.generate(TABLES)
CONDOMINIUMS = DOCUMENT["condominiums"]
BY_RECIPE = {c["recipe"]: c for c in CONDOMINIUMS}


def private_land(condominium: dict) -> Decimal:
    return sum((Decimal(u["private_land_m2"]) for u in condominium["units"] if u["private_land_m2"]), Decimal(0))


def shares(condominium: dict) -> list:
    return [u["undivided_share_pct"] for u in condominium["units"]]


class CommittedFile(unittest.TestCase):
    def test_condominiums_json_is_up_to_date(self):
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            self.assertEqual(gen.main(["--check"]), 0, "run data-pipeline/generate_synthetic_condominiums.py")

    def test_same_seed_same_text(self):
        self.assertEqual(parcels.render(gen.generate(TABLES)), parcels.render(DOCUMENT))

    def test_another_seed_lands_elsewhere(self):
        self.assertNotEqual(parcels.render(gen.generate(TABLES, seed=1)), parcels.render(DOCUMENT))


class Recipes(unittest.TestCase):
    def test_one_condominium_per_recipe_with_a_fictitious_key(self):
        self.assertEqual(len(CONDOMINIUMS), len(gen.RECIPES))
        self.assertEqual(len(BY_RECIPE), len(gen.RECIPES), "recipe slugs must be unique")
        keys = [c["synthetic_key"] for c in CONDOMINIUMS]
        self.assertEqual(len(set(keys)), len(keys))
        for key in keys:
            self.assertRegex(key, r"^SYN-2027-C[0-9]{3}$")

    def test_every_recipe_names_a_known_modality_and_source(self):
        for recipe in gen.RECIPES:
            self.assertIn(recipe.modality, gen.MODALITIES, recipe.slug)
            self.assertIn(recipe.undivided, gen.UNDIVIDED_SOURCES, recipe.slug)
            for group in recipe.groups:
                self.assertIn(group.part, gen.PARTS, recipe.slug)

    def test_the_part_of_each_unit_follows_the_modality(self):
        for condominium in CONDOMINIUMS:
            parts = {u["part"] for u in condominium["units"]}
            if condominium["modality"] == "mixto":
                self.assertEqual(parts, {"horizontal", "vertical"}, condominium["recipe"])
            else:
                self.assertEqual(parts, {condominium["modality"]}, condominium["recipe"])

    def test_private_land_exists_only_in_the_horizontal_part(self):
        # «Determinable solo para condominios en su modalidad horizontal» (RCAT art. 63 fr. II).
        for condominium in CONDOMINIUMS:
            for unit in condominium["units"]:
                has_land = unit["private_land_m2"] is not None
                self.assertEqual(has_land, unit["part"] == "horizontal", unit["unit_code"])

    def test_unit_codes_are_unique_within_a_condominium(self):
        for condominium in CONDOMINIUMS:
            codes = [u["unit_code"] for u in condominium["units"]]
            self.assertEqual(len(set(codes)), len(codes), condominium["recipe"])

    def test_the_land_holds_the_private_areas_except_where_the_exercise_says_not(self):
        for condominium in CONDOMINIUMS:
            total = Decimal(condominium["land_area_m2"])
            if condominium["recipe"] == "terreno-comun-negativo":
                self.assertLess(total, private_land(condominium))
            else:
                self.assertGreater(total, private_land(condominium), condominium["recipe"])

    def test_units_and_commons_carry_published_typologies_in_their_unit(self):
        for condominium in CONDOMINIUMS:
            built = [b for u in condominium["units"] for b in u["buildings"]] + condominium["common_buildings"]
            for building in built:
                published = TABLES.typologies[building["typology"]]
                self.assertEqual(building["unit"], published.unit, building["typology"])
                self.assertIn(building["conservation"], parcels.GRADES)


class DeclaredIndivisos(unittest.TestCase):
    def test_split_hundred_closes_exactly_at_five_decimals(self):
        for weights in ([1] * 3, [1] * 6, [1] * 7, [1, 1, 1, 1, 1, 2], [3, 5, 11]):
            parts = gen.split_hundred(weights)
            self.assertEqual(sum(parts), Decimal("100.00000"), weights)
            for part in parts:
                self.assertEqual(part, part.quantize(gen.UNDIVIDED_STEP))

    def test_split_hundred_follows_the_weights(self):
        parts = gen.split_hundred([1, 1, 2])
        self.assertEqual(parts, [Decimal("25.00000"), Decimal("25.00000"), Decimal("50.00000")])

    def test_the_authority_case_declares_nothing(self):
        for recipe in ("horizontal-por-autoridad", "vertical-por-autoridad", "mixto-formula-del-reglamento"):
            self.assertEqual(set(shares(BY_RECIPE[recipe])), {None}, recipe)
            self.assertIsNone(BY_RECIPE[recipe]["undivided_source"])

    def test_the_memoria_and_the_assembly_close_at_one_hundred(self):
        for recipe, source in (("horizontal-memoria-descriptiva", "memoria-descriptiva"), ("vertical-asamblea", "asamblea")):
            condominium = BY_RECIPE[recipe]
            self.assertEqual(condominium["undivided_source"], source)
            self.assertEqual(sum(Decimal(s) for s in shares(condominium)), Decimal("100.00000"))

    def test_the_assembly_gives_the_penthouse_twice_a_department(self):
        declared = [Decimal(s) for s in shares(BY_RECIPE["vertical-asamblea"])]
        self.assertGreater(declared[-1], declared[0] * Decimal("1.99"))

    def test_the_not_closing_memoria_adds_up_to_ninety_eight(self):
        total = sum(Decimal(s) for s in shares(BY_RECIPE["indivisos-no-cierran"]))
        self.assertEqual(total, Decimal("98.00000"))

    def test_the_incomplete_memoria_leaves_out_one_unit(self):
        declared = shares(BY_RECIPE["indivisos-incompletos"])
        self.assertEqual(declared.count(None), 1)


class TotalConstruction(unittest.TestCase):
    def built_m2(self, condominium: dict) -> Decimal:
        built = [b for u in condominium["units"] for b in u["buildings"]] + condominium["common_buildings"]
        return sum((Decimal(b["quantity"]) for b in built if b["unit"] == "M2"), Decimal(0))

    def test_declared_only_where_the_exercise_checks_it(self):
        declared = {c["recipe"] for c in CONDOMINIUMS if c["total_construction_m2"] is not None}
        self.assertEqual(declared, {"construccion-comun-no-cuadra", "integrador-condominio"})

    def test_consistent_total_counts_every_square_metre_and_nothing_else(self):
        condominium = BY_RECIPE["integrador-condominio"]
        self.assertEqual(Decimal(condominium["total_construction_m2"]), self.built_m2(condominium))

    def test_inconsistent_total_has_five_square_metres_no_construction_accounts_for(self):
        condominium = BY_RECIPE["construccion-comun-no-cuadra"]
        self.assertEqual(Decimal(condominium["total_construction_m2"]) - self.built_m2(condominium), Decimal("5.00"))


class Location(unittest.TestCase):
    def test_every_condominium_sits_on_a_published_residential_block(self):
        for condominium in CONDOMINIUMS:
            loc = condominium["location"]
            area = TABLES.area_of_block[(loc["municipality_code"], loc["zone"], loc["block"])]
            self.assertEqual(area.code, loc["area_code"])
            self.assertEqual(area.kind[0], "H", condominium["recipe"])

    def test_the_integrating_exercise_enters_by_a_published_band(self):
        loc = BY_RECIPE["integrador-condominio"]["location"]
        bands = TABLES.bands_of_block[(loc["municipality_code"], loc["zone"], loc["block"])]
        self.assertIn(loc["main_access_street"], {band.street for band in bands})


if __name__ == "__main__":
    unittest.main()
