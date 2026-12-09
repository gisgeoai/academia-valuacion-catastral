"""Tests for the file validation of load_synthetic_condominiums.py (standard library only, no database).

Run from the repository root:  python3 -m unittest discover -s data-pipeline/tests -v
"""

import copy
import random
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import load_synthetic_condominiums as lc  # noqa: E402
import load_synthetic_parcels as lp  # noqa: E402

SYNTHETIC = lc.REPO / lc.SYNTHETIC_DIR
CONDOMINIUMS = lp.read_json(SYNTHETIC / lc.CONDOMINIUMS_FILE)
RESULTS = lp.read_json(SYNTHETIC / lc.RESULTS_FILE)
PARCEL_KEYS = {p["synthetic_key"] for p in lp.read_json(SYNTHETIC / lp.PARCELS_FILE)["parcels"]}


def condominium(key: str, document: dict) -> dict:
    return next(c for c in document["condominiums"] if c["synthetic_key"] == key)


def problems_after(change, parcel_keys: set[str] = PARCEL_KEYS) -> list[str]:
    condominiums_doc, results_doc = copy.deepcopy(CONDOMINIUMS), copy.deepcopy(RESULTS)
    change(condominiums_doc, results_doc)
    return lc.validate_documents(condominiums_doc, results_doc, parcel_keys)


class PublishedFilesTest(unittest.TestCase):
    def test_versioned_files_are_valid(self):
        self.assertEqual(lc.validate_documents(CONDOMINIUMS, RESULTS, PARCEL_KEYS), [])
        self.assertEqual(lc.validate_all(SYNTHETIC), len(CONDOMINIUMS["condominiums"]))

    def test_check_only_does_not_need_a_database(self):
        self.assertEqual(lc.main(["--check-only"]), 0)

    def test_the_rules_match_the_engine_vocabulary(self):
        self.assertEqual(lc.MODALITIES, {c["modality"] for c in CONDOMINIUMS["condominiums"]})
        self.assertEqual(lc.PARTS, {u["part"] for c in CONDOMINIUMS["condominiums"] for u in c["units"]})


class PairingTest(unittest.TestCase):
    def test_results_in_another_order_are_refused(self):
        problems = problems_after(lambda c, r: r["results"].reverse())
        self.assertTrue(any("npm run casos" in p for p in problems), problems)

    def test_a_key_that_is_also_a_parcel_is_refused(self):
        key = CONDOMINIUMS["condominiums"][0]["synthetic_key"]
        problems = problems_after(lambda c, r: None, PARCEL_KEYS | {key})
        self.assertTrue(any("also used by a parcel" in p for p in problems), problems)

    def test_a_result_without_outcome_is_refused(self):
        problems = problems_after(lambda c, r: r["results"][0].pop("outcome"))
        self.assertTrue(any("has no outcome" in p for p in problems), problems)


class UnitTest(unittest.TestCase):
    def test_a_vertical_unit_has_no_private_land(self):
        def change(c, r):
            condominium("SYN-2027-C003", c)["units"][0]["private_land_m2"] = "50.00"
        self.assertTrue(any("RCAT art. 63 fr. II" in p for p in problems_after(change)))

    def test_the_part_of_a_unit_is_the_modality_outside_a_mixed_condominium(self):
        def change(c, r):
            condominium("SYN-2027-C001", c)["units"][0]["part"] = "vertical"
        self.assertTrue(any("every unit is horizontal" in p for p in problems_after(change)))

    def test_a_mixed_condominium_takes_both_parts(self):
        parts = {u["part"] for u in condominium("SYN-2027-C011", CONDOMINIUMS)["units"]}
        self.assertEqual(parts, {"horizontal", "vertical"})

    def test_an_indiviso_has_five_decimals(self):
        def change(c, r):
            condominium("SYN-2027-C004", c)["units"][0]["undivided_share_pct"] = "25.0"
        self.assertTrue(any("five places" in p for p in problems_after(change)))

    def test_an_indiviso_is_above_zero(self):
        def change(c, r):
            condominium("SYN-2027-C004", c)["units"][0]["undivided_share_pct"] = "0.00000"
        self.assertTrue(any("five places" in p for p in problems_after(change)))

    def test_indivisos_that_do_not_close_are_stored_as_declared(self):
        # Migration 0012: closing at 100 % is the engine's judgment, not the loader's.
        def change(c, r):
            for unit in condominium("SYN-2027-C004", c)["units"]:
                unit["undivided_share_pct"] = "10.00000"
        self.assertEqual(problems_after(change), [])

    def test_the_source_goes_with_declared_indivisos(self):
        def without_source(c, r):
            condominium("SYN-2027-C004", c)["undivided_source"] = None
        def source_without_indivisos(c, r):
            condominium("SYN-2027-C001", c)["undivided_source"] = "asamblea"
        for change in (without_source, source_without_indivisos):
            self.assertTrue(any("undivided_source is declared exactly" in p for p in problems_after(change)))

    def test_unit_codes_do_not_repeat(self):
        def change(c, r):
            units = condominium("SYN-2027-C001", c)["units"]
            units[1]["unit_code"] = units[0]["unit_code"]
        self.assertTrue(any("repeated unit_code" in p for p in problems_after(change)))

    def test_a_quantity_has_two_decimals(self):
        def change(c, r):
            condominium("SYN-2027-C004", c)["units"][0]["buildings"][0]["quantity"] = "101.6"
        self.assertTrue(any("two places" in p for p in problems_after(change)))

    def test_common_buildings_follow_the_building_rules(self):
        def change(c, r):
            condominium("SYN-2027-C001", c)["common_buildings"][0]["conservation"] = "Bueno"
        self.assertTrue(any("C001 common" in p for p in problems_after(change)))


class CondominiumTest(unittest.TestCase):
    def test_unknown_modality_is_refused(self):
        def change(c, r):
            condominium("SYN-2027-C001", c)["modality"] = "Horizontal"
        self.assertTrue(any("unknown modality" in p for p in problems_after(change)))

    def test_a_condominium_has_units(self):
        def change(c, r):
            condominium("SYN-2027-C001", c)["units"] = []
        self.assertTrue(any("at least one unit" in p for p in problems_after(change)))

    def test_total_construction_is_positive_when_declared(self):
        def change(c, r):
            condominium("SYN-2027-C010", c)["total_construction_m2"] = "0.00"
        self.assertTrue(any("total_construction_m2" in p for p in problems_after(change)))


class GeneratorFormatTest(unittest.TestCase):
    def test_between_keeps_two_decimals(self):
        import generate_synthetic_parcels as gen
        # 101.60 divided by 100 would print as 101.6, which the schema's format refuses.
        value = gen.between(random.Random(0), "101.60", "101.60")
        self.assertEqual(str(value), "101.60")


if __name__ == "__main__":
    unittest.main()
