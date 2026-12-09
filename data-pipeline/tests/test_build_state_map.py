"""The State of Mexico map of the home page (data/map/2027/state_map.json)."""

from __future__ import annotations

import csv
import json
import sys
import unittest
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import build_state_map as m  # noqa: E402

MAP = json.loads(m.OUTPUT.read_text(encoding="utf-8"))
SOURCE = Path.home() / "dev" / "datos" / "fuentes-inegi" / "mg2024" / "extraido" / "conjunto_de_datos" / "15mun"


class TestSimplify(unittest.TestCase):
    def test_drops_points_on_a_straight_line(self):
        self.assertEqual(m.simplify([(0, 0), (1, 0), (2, 0), (3, 0)], 0.5), [(0, 0), (3, 0)])

    def test_keeps_a_point_farther_than_the_tolerance(self):
        self.assertEqual(m.simplify([(0, 0), (1, 2), (2, 0)], 0.5), [(0, 0), (1, 2), (2, 0)])

    def test_drops_a_point_within_the_tolerance(self):
        self.assertEqual(m.simplify([(0, 0), (1, 0.2), (2, 0)], 0.5), [(0, 0), (2, 0)])


class TestCommittedMap(unittest.TestCase):
    def test_has_the_125_municipalities_of_the_catalog(self):
        with m.CATALOG.open(encoding="utf-8", newline="") as f:
            catalog = {r["cadastral_code"]: r for r in csv.DictReader(f)}
        codes = [x["cadastral_code"] for x in MAP["municipalities"]]
        self.assertEqual(codes, sorted(catalog))
        for x in MAP["municipalities"]:
            self.assertEqual(x["inegi_code"], catalog[x["cadastral_code"]]["inegi_code"])

    def test_every_municipality_has_an_outline(self):
        for x in MAP["municipalities"]:
            self.assertRegex(x["path"], r"^M[\d.,L]+Z", x["name"])

    def test_the_summary_is_exactly_what_the_published_tables_say(self):
        for x in MAP["municipalities"]:
            self.assertEqual(x["published"], m.published_summary(x["cadastral_code"]), x["name"])

    def test_the_lowest_and_highest_are_published_records_and_in_order(self):
        for x in MAP["municipalities"]:
            p = x["published"]
            self.assertLessEqual(Decimal(p["lowest"]["value_per_m2"]), Decimal(p["highest"]["value_per_m2"]))
            self.assertGreater(p["homogeneous_areas"], 0, x["name"])
            self.assertRegex(p["highest"]["value_per_m2"], r"^\d+\.\d{2}$")

    def test_credits_inegi_and_says_what_was_transformed(self):
        src = MAP["outline_source"]
        self.assertEqual(src["credit"], "Fuente: INEGI, Marco Geoestadístico 2024")
        self.assertIn("simplificados", src["transformation"])
        self.assertIn("no es un producto de INEGI", src["transformation"])
        self.assertIn("fuente oficial de la división político-administrativa", src["not_official_boundaries"])
        self.assertEqual(src["zip_sha256"], m.SOURCE_ZIP_SHA256)


@unittest.skipUnless(SOURCE.with_suffix(".shp").exists(), "INEGI source not on this machine")
class TestRegeneration(unittest.TestCase):
    def test_the_committed_file_is_what_the_generator_writes_today(self):
        self.assertEqual(m.OUTPUT.read_text(encoding="utf-8"), m.render(m.build(SOURCE)))

    def test_reads_the_125_records_of_state_15(self):
        rows = m.read_dbf(SOURCE.with_suffix(".dbf"))
        self.assertEqual(len(rows), 125)
        self.assertEqual({r["CVE_ENT"] for r in rows}, {"15"})


if __name__ == "__main__":
    unittest.main()
