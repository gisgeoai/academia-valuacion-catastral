"""Tests for the V1 validation of load_catalogs.py (standard library only, no database).

Run from the repository root:  python3 -m unittest discover -s data-pipeline/tests -v
"""

import copy
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import load_catalogs as lc  # noqa: E402

CATALOGS = lc.REPO / lc.CATALOG_DIR


def construction() -> lc.Table:
    return lc.read_csv(CATALOGS / lc.CONSTRUCTION_FILE)


def municipalities() -> lc.Table:
    return lc.read_csv(CATALOGS / lc.MUNICIPALITY_FILE)


def with_row(table: lc.Table, index: int, **changes: str) -> lc.Table:
    rows = copy.deepcopy(table.rows)
    rows[index].update(changes)
    return lc.Table(table.header, rows)


class PublishedFilesTest(unittest.TestCase):
    def test_construction_file_is_valid(self):
        self.assertEqual(lc.validate_construction(construction()), [])

    def test_municipality_file_is_valid(self):
        self.assertEqual(lc.validate_municipalities(municipalities()), [])

    def test_control_rows_as_published(self):
        rows = {row["code"]: row for row in construction().rows}
        self.assertEqual((rows["HB3"]["unit"], rows["HB3"]["value_2027"], rows["HB3"]["source_page"]), ("M2", "6302.00", "722"))
        self.assertEqual((rows["EB1"]["unit"], rows["EB1"]["value_2027"], rows["EB1"]["source_page"]), ("ML", "435.00", "724"))
        toluca = next(row for row in municipalities().rows if row["cadastral_code"] == "101")
        self.assertEqual((toluca["inegi_code"], toluca["name_inegi"]), ("106", "Toluca"))


class ConstructionRulesTest(unittest.TestCase):
    def assertRejected(self, table, fragment):
        errors = lc.validate_construction(table)
        self.assertTrue(any(fragment in error for error in errors), errors)

    def test_header_must_match(self):
        table = construction()
        self.assertRejected(lc.Table(["code", "unit"], table.rows), "header")

    def test_row_count(self):
        table = construction()
        self.assertRejected(lc.Table(table.header, table.rows[:-1]), "118 rows")

    def test_code_format(self):
        self.assertRejected(with_row(construction(), 0, code="HA5"), "category 1-4")
        self.assertRejected(with_row(construction(), 0, code="XA1"), "category 1-4")

    def test_duplicate_code(self):
        table = construction()
        self.assertRejected(with_row(table, 1, code=table.rows[0]["code"]), "duplicate code")

    def test_unit(self):
        self.assertRejected(with_row(construction(), 0, unit="m2"), "unit")

    def test_value_format_and_sign(self):
        self.assertRejected(with_row(construction(), 0, value_2027="1,475.00"), "two decimals")
        self.assertRejected(with_row(construction(), 0, value_2027="0.00"), "greater than 0")

    def test_source_page_range(self):
        self.assertRejected(with_row(construction(), 0, source_page="3"), "722-745")

    def test_empty_category(self):
        self.assertRejected(with_row(construction(), 0, category="  "), "empty category")


class MunicipalityRulesTest(unittest.TestCase):
    def assertRejected(self, table, fragment):
        errors = lc.validate_municipalities(table)
        self.assertTrue(any(fragment in error for error in errors), errors)

    def test_row_count(self):
        table = municipalities()
        self.assertRejected(lc.Table(table.header, table.rows[:124]), "124 rows")

    def test_codes_are_three_digits(self):
        self.assertRejected(with_row(municipalities(), 0, cadastral_code="1"), "cadastral_code")
        self.assertRejected(with_row(municipalities(), 0, inegi_code="24"), "inegi_code")

    def test_duplicate_codes(self):
        table = municipalities()
        self.assertRejected(with_row(table, 1, cadastral_code=table.rows[0]["cadastral_code"]), "duplicate cadastral_code")
        self.assertRejected(with_row(table, 1, inegi_code=table.rows[0]["inegi_code"]), "duplicate inegi_code")

    def test_state_is_estado_de_mexico(self):
        self.assertRejected(with_row(municipalities(), 0, inegi_state_code="09"), "inegi_state_code")

    def test_regulation_name_upper_case(self):
        self.assertRejected(with_row(municipalities(), 0, name_reglamento="Cuautitlan"), "upper case")

    def test_names_without_surrounding_spaces(self):
        self.assertRejected(with_row(municipalities(), 0, name_inegi=" Cuautitlán"), "surrounding spaces")


class ValidateAllTest(unittest.TestCase):
    def test_missing_directory_raises(self):
        with self.assertRaises(FileNotFoundError):
            lc.validate_all(Path("/nonexistent"))


if __name__ == "__main__":
    unittest.main()
