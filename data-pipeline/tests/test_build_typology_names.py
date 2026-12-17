"""Typology names (data/catalogs/2027/typology_names.csv, from RCAT art. 48)."""

from __future__ import annotations

import csv
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import build_typology_names as m  # noqa: E402

with m.OUTPUT.open(encoding="utf-8", newline="") as fh:
    ROWS = list(csv.DictReader(fh))
with m.PRICED.open(encoding="utf-8", newline="") as fh:
    PRICED = {r["code"]: r for r in csv.DictReader(fh)}


class Catalogue(unittest.TestCase):
    def test_one_row_per_priced_typology_in_the_decree_order(self) -> None:
        self.assertEqual([r["code"] for r in ROWS], list(PRICED))

    def test_the_category_matches_the_decree_and_the_code_digit(self) -> None:
        digit = {"Baja": "1", "Media": "2", "Alta": "3", "Muy alta": "4"}
        for r in ROWS:
            self.assertEqual(r["category"].upper(), m.category_of(PRICED[r["code"]]["category"]), r["code"])
            # The digit is the category of the class except in a few sheets the decree also numbers so.
            self.assertIn(r["code"][2], digit.values(), r["code"])

    def test_the_use_follows_the_first_letter(self) -> None:
        for r in ROWS:
            self.assertEqual(r["use_name"], m.USES[r["code"][0]])

    def test_known_sheets_with_their_page(self) -> None:
        by_code = {r["code"]: r for r in ROWS}
        self.assertEqual((by_code["HA1"]["name"], by_code["HA1"]["rcat_page"]), ("HABITACIONAL PRECARIA BAJA", "37"))
        self.assertEqual(by_code["IK4"]["class_name"], "Planta tratadora")
        self.assertEqual(by_code["EM1"]["class_name"], "Cancha césped")


class Parsing(unittest.TestCase):
    def test_the_errata_read_the_letter_i_as_the_digit_one(self) -> None:
        text = "Artículo 48. x\\nIAI\\nINDUSTRIAL ECONÓMICA BAJA\\n".replace("\\n", "\n")
        self.assertEqual(m.sheets(text), {"IA1": ("INDUSTRIAL ECONÓMICA BAJA", 0)})

    def test_page_furniture_between_code_and_heading_is_skipped(self) -> None:
        text = "Artículo 48. x\nHF1\n<<<PAGE 61>>>\n60\nHABITACIONAL MUY BUENA BAJA\n"
        self.assertEqual(m.sheets(text), {"HF1": ("HABITACIONAL MUY BUENA BAJA", 61)})

    def test_class_without_use_or_category(self) -> None:
        self.assertEqual(m.class_name("HABITACIONAL MUY BUENA BAJA", "H", "BAJA"), "Muy buena")
        self.assertEqual(m.class_name("INDUSTRIAL TANQUE BAJA (CISTERNA)", "I", "BAJA"), "Tanque (cisterna)")
        self.assertEqual(m.class_name("CANCHA CÉSPED (BAJA)", "E", "BAJA"), "Cancha césped")


class Descriptions(unittest.TestCase):
    def test_every_typology_has_a_verbatim_structure(self) -> None:
        for r in ROWS:
            self.assertTrue(r["structure"], r["code"])
            self.assertNotIn("REGLAMENTO DEL TÍTULO QUINTO", r["structure"], r["code"])

    def test_known_fields_read_whole(self) -> None:
        by_code = {r["code"]: r for r in ROWS}
        self.assertTrue(by_code["HD2"]["structure"].startswith("Muro de carga confinados con cadenas y castillos de concreto armado."))
        self.assertTrue(by_code["HD2"]["roof"].startswith("Losa maciza de 10 centímetros"))
        self.assertTrue(by_code["IK4"]["structure"].startswith("Instalaciones contenedoras"))

    def test_a_field_runs_across_lines_and_skips_the_running_header(self) -> None:
        body = "HD2\nObra:\nEstructura: Muro de carga\nREGLAMENTO DEL TÍTULO QUINTO DEL CÓDIGO FINANCIERO DEL\n52\nconfinados.\nTechumbre: Losa.\n"
        self.assertEqual(m.descriptions(body), {"HD2": ("Muro de carga confinados.", "Losa.")})


if __name__ == "__main__":
    unittest.main()
