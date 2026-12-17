"""Name matching of the band streets (data-pipeline/build_pilot_blocks.py).

The block files are checked once they are built (see the integrity test below); these unit tests pin
how a street of Decree 386 is matched to a line of IGECEM «Red Vial 2024».
"""

from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import build_pilot_blocks as m  # noqa: E402


class StreetKey(unittest.TestCase):
    def test_drops_the_street_type_accents_and_case(self) -> None:
        self.assertEqual(m.street_key("AVENIDA DE LOS FRESNOS"), "DE LOS FRESNOS")
        self.assertEqual(m.street_key("Avenida De los Fresnos"), "DE LOS FRESNOS")
        self.assertEqual(m.street_key("BLVD. Solidaridad"), "SOLIDARIDAD")
        self.assertEqual(m.street_key("Calle José María Morelos"), "JOSE MARIA MORELOS")

    def test_drops_a_type_the_decree_printed_truncated(self) -> None:
        self.assertEqual(m.street_key("CARRETE TOLUCA NAUCALPAN"), "TOLUCA NAUCALPAN")
        self.assertEqual(m.street_key("BOULEVA AEROPUERTO"), "AEROPUERTO")

    def test_keeps_a_name_that_is_only_a_type(self) -> None:
        self.assertEqual(m.street_key("CALZADA"), "CALZADA")


class SameStreet(unittest.TestCase):
    def test_equal_names_match(self) -> None:
        self.assertTrue(m.same_street("HIDALGO", "HIDALGO"))

    def test_a_truncated_decree_name_matches_by_prefix(self) -> None:
        self.assertTrue(m.same_street("INDEPENDEN", "INDEPENDENCIA"))

    def test_a_road_named_by_the_end_of_the_decree_name_matches(self) -> None:
        self.assertTrue(m.same_street("CUAUTITLAN MELCHOR OCAMPO", "MELCHOR OCAMPO"))
        self.assertFalse(m.same_street("CUAUTITLAN MELCHOR OCAMPO", "OCAMPO"))
        self.assertFalse(m.same_street("CUAUTITLAN MELCHOR OCAMPO", "TLAN MELCHOR OCAMPO"))

    def test_short_or_different_names_do_not_match(self) -> None:
        self.assertFalse(m.same_street("SAN", "SAN ISIDRO"))
        self.assertFalse(m.same_street("HIDALGO", "MORELOS"))
        self.assertFalse(m.same_street("", "HIDALGO"))


class Simplify(unittest.TestCase):
    def test_keeps_the_ends_and_drops_collinear_points(self) -> None:
        line = [[0.0, 0.0], [1.0, 0.0], [2.0, 0.0]]
        self.assertEqual(m.simplify(line, 1e-6), [[0.0, 0.0], [2.0, 0.0]])


class Encode(unittest.TestCase):
    def test_first_point_then_steps_in_hundred_thousandths_of_a_degree(self) -> None:
        self.assertEqual(m.encode([[-99.6, 19.26], [-99.59999, 19.26002]]), [-9960000, 1926000, 1, 2])


@unittest.skipUnless(m.OUTPUT.exists() and any(m.OUTPUT.glob("*.json")), "block files not built")
class BuiltFiles(unittest.TestCase):
    def test_every_block_has_zone_code_and_a_closed_ring(self) -> None:
        for path in sorted(m.OUTPUT.glob("*.json")):
            doc = json.loads(path.read_text(encoding="utf-8"))
            self.assertTrue(doc["manzanas"], path.name)
            for b in doc["manzanas"]:
                self.assertRegex(b["z"], r"^\d{2}$")
                self.assertRegex(b["m"], r"^\d{3}$")
                for ring in b["r"]:
                    # A closed ring: its steps add up to nothing after the first point.
                    self.assertEqual(sum(ring[2::2]), 0)
                    self.assertEqual(sum(ring[3::2]), 0)


if __name__ == "__main__":
    unittest.main()
