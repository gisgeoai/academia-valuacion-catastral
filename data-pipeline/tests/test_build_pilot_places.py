"""Places of the pilot «Estima tu terreno» (data/map/2027/pilot_places.json)."""

from __future__ import annotations

import csv
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import build_pilot_places as m  # noqa: E402

DOC = json.loads(m.OUTPUT.read_text(encoding="utf-8"))
# The State of Mexico lies within these limits (INEGI 15mun, about 18.36° to 20.29° N, 98.59° to
# 100.62° W); a box or point outside them is a transformation error.
STATE = (-100.7, 18.3, -98.5, 20.4)


class TestHelpers(unittest.TestCase):
    def test_normalize_ignores_accents_case_and_spaces(self):
        self.assertEqual(m.normalize("  Barrio  de la ASUNCIÓN "), "barrio de la asuncion")

    def test_widen_rounds_outward(self):
        self.assertEqual(m.widen((-99.64712, 19.21561, -99.51261, 19.28711)), [-99.6472, 19.2156, -99.5126, 19.2872])

    def test_widen_keeps_an_exact_value(self):
        self.assertEqual(m.widen((-99.5, 19.25, -99.25, 19.5)), [-99.5, 19.25, -99.25, 19.5])

    def test_dedupe_keeps_the_first_of_a_name_and_sorts(self):
        places = [
            {"name": "San José", "kind": "colonia", "lon": 1, "lat": 1},
            {"name": "Centro", "kind": "colonia", "lon": 2, "lat": 2},
            {"name": "San Jose", "kind": "localidad", "lon": 3, "lat": 3},
        ]
        self.assertEqual(
            m.dedupe(places),
            [{"name": "Centro", "kind": "colonia", "lon": 2, "lat": 2}, {"name": "San José", "kind": "colonia", "lon": 1, "lat": 1}],
        )

    def test_dedupe_drops_an_empty_name(self):
        self.assertEqual(m.dedupe([{"name": "  ", "kind": "colonia", "lon": 0, "lat": 0}]), [])


class TestCommittedFile(unittest.TestCase):
    def test_has_the_125_municipalities_of_the_catalog_in_order(self):
        with m.CATALOG.open(encoding="utf-8", newline="") as f:
            codes = sorted(row["cadastral_code"] for row in csv.DictReader(f))
        self.assertEqual([x["cadastral_code"] for x in DOC["municipalities"]], codes)
        self.assertEqual(len(codes), 125)

    def test_every_box_is_valid_and_inside_the_state(self):
        for mun in DOC["municipalities"]:
            w, s, e, n = mun["bbox"]
            with self.subTest(mun=mun["cadastral_code"]):
                self.assertLess(w, e)
                self.assertLess(s, n)
                self.assertTrue(STATE[0] <= w and e <= STATE[2] and STATE[1] <= s and n <= STATE[3])
                self.assertEqual([round(v, 4) for v in mun["bbox"]], mun["bbox"])

    def test_every_municipality_has_a_place_to_centre_the_map(self):
        for mun in DOC["municipalities"]:
            with self.subTest(mun=mun["cadastral_code"]):
                self.assertGreater(len(mun["places"]), 0)

    def test_every_place_is_named_typed_and_inside_its_municipality_box(self):
        for mun in DOC["municipalities"]:
            w, s, e, n = mun["bbox"]
            for p in mun["places"]:
                with self.subTest(mun=mun["cadastral_code"], place=p["name"]):
                    self.assertTrue(p["name"].strip())
                    self.assertIn(p["kind"], m.KINDS)
                    self.assertTrue(w <= p["lon"] <= e and s <= p["lat"] <= n)
                    self.assertEqual(round(p["lon"], 5), p["lon"])

    def test_names_are_unique_and_sorted_within_a_municipality(self):
        for mun in DOC["municipalities"]:
            keys = [m.normalize(p["name"]) for p in mun["places"]]
            with self.subTest(mun=mun["cadastral_code"]):
                self.assertEqual(len(keys), len(set(keys)))
                self.assertEqual(keys, sorted(keys))

    def test_states_its_sources_and_licenses(self):
        sources = DOC["sources"]
        self.assertIn("INEGI", sources["extent_and_localities"]["credit"])
        self.assertIn("OpenStreetMap", sources["colonias"]["credit"])
        self.assertIn("odbl", sources["colonias"]["license"].lower())
        self.assertEqual(sources["colonias"]["sha256"], m.OSM_SHA256)

    def test_carries_no_cadastral_field(self):
        allowed = {"name", "kind", "lon", "lat"}
        for mun in DOC["municipalities"]:
            self.assertEqual(set(mun), {"cadastral_code", "inegi_code", "name", "bbox", "places"})
            for p in mun["places"]:
                self.assertEqual(set(p), allowed)


if __name__ == "__main__":
    unittest.main()
