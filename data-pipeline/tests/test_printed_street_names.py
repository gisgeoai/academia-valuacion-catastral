"""The 8 band rows whose street name the Decreto 386 prints with a lost accented letter (pending 19).

The page images of the official PDF print «MARÃA», «NICOLÃS», «ENRÃQUEZ» and «COMPAÃ» exactly as the
text layer gives them (checked on 2026-12-09 against pages 200, 390, 539, 563, 564 and 596). The
extracted value is the published one, so nothing is corrected or quarantined
(docs/reglas-valuacion.md section 3.2). This test pins the rows: if an extraction or a new edition
brings another «Ã», it fails and the new row has to be checked against its page image first.

Run from the repository root:  python3 -m unittest discover -s data-pipeline/tests -v
"""

from __future__ import annotations

import csv
import unittest
from pathlib import Path

LAND_VALUES = Path(__file__).resolve().parents[2] / "data" / "land_values" / "2027"

# (municipality code, zone, band COD, PDF page, street name as printed)
PRINTED_WITH_LOST_LETTER = {
    ("040", "02", "317", "200", "PLAZA PLAZUELA FCA. MARÃA"),
    ("085", "05", "361", "390", "AVENIDA FERROCARRIL CANAL DE LA COMPAÃ"),
    ("101", "04", "692", "539", "CALLE NICOLÃS BRAVO NORTE"),
    ("101", "24", "736", "563", "CALLE MARÃA DEL REFUGIO ALEXANDER T"),
    ("101", "25", "733", "564", "CALLE MARÃA DEL REFUGIO ALEXANDER T"),
    ("101", "25", "734", "564", "CALLE MARÃA DEL REFUGIO ALEXANDER T"),
    ("101", "25", "735", "564", "CALLE MARÃA DEL REFUGIO ALEXANDER T"),
    ("103", "04", "340", "596", "CALLE HERIBERTO ENRÃQUEZ"),
}


def band_rows() -> list[dict[str, str]]:
    rows: list[dict[str, str]] = []
    for path in sorted(LAND_VALUES.glob("*/value_bands.csv")):
        with path.open(encoding="utf-8", newline="") as handle:
            rows.extend(csv.DictReader(handle))
    return rows


def area_names() -> list[str]:
    # Areas carry no street name; this guards the assumption if a column ever appears.
    names: list[str] = []
    for path in sorted(LAND_VALUES.glob("*/homogeneous_areas.csv")):
        with path.open(encoding="utf-8", newline="") as handle:
            names.extend(v for row in csv.DictReader(handle) for v in row.values() if v)
    return names


class PrintedStreetNamesTest(unittest.TestCase):
    def test_exactly_the_eight_rows_print_a_lost_letter(self):
        found = {
            (r["municipality_code"], r["zone"], r["cod"], r["source_page"], r["street_name"])
            for r in band_rows()
            if "Ã" in r["street_name"]
        }
        self.assertEqual(found, PRINTED_WITH_LOST_LETTER)

    def test_they_are_kept_as_printed(self):
        # Never "corrected": no row of the extraction spells the repaired names.
        names = {r["street_name"] for r in band_rows()}
        for repaired in ("CALLE NICOLÁS BRAVO NORTE", "CALLE HERIBERTO ENRÍQUEZ", "PLAZA PLAZUELA FCA. MARÍA"):
            self.assertNotIn(repaired, names)

    def test_no_area_row_prints_a_lost_letter(self):
        self.assertFalse(any("Ã" in v for v in area_names()))


if __name__ == "__main__":
    unittest.main()
