"""Tests for documented source exceptions: loader, V1 awareness and quarantine split."""

from __future__ import annotations

import sys
import tempfile
import unittest
from dataclasses import replace
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import extract_land_values as ev  # noqa: E402
import validate_land_values as vv  # noqa: E402

PIPELINE = Path(__file__).resolve().parent.parent
FIXTURES = Path(__file__).resolve().parent / "fixtures"
SHA = "0" * 64
HEADER = "pdf_page,municipio,zona,cod,record_kind,field,published_value,treatment,verified_on,evidence\n"
GOOD_ROW = '31,TULTITLAN,01,060,area,val_m2,0.0,quarantine,2026-12-04,"printed as 0.0"\n'


def zero_area(**kw) -> ev.AreaRecord:
    base = dict(
        municipio="TULTITLAN", zona="01", manzanas=("617", "618"), cod="060", area_type="I2",
        frente=Decimal(40), fondo=Decimal(80), area=Decimal(3200), val_m2=Decimal("0.0"),
        page=31, line=52, pdf_sha256=SHA,
    )
    return ev.AreaRecord(**{**base, **kw})


def other_area(**kw) -> ev.AreaRecord:
    return zero_area(**{**dict(cod="004", manzanas=("803",), val_m2=Decimal("1397.00"), line=60), **kw})


def exc(**kw) -> vv.SourceException:
    base = dict(
        pdf_page=31, municipio="TULTITLAN", zona="01", cod="060", record_kind="area", field="val_m2",
        published_value="0.0", treatment="quarantine", verified_on="2026-12-04", evidence="printed as 0.0",
    )
    return vv.SourceException(**{**base, **kw})


def load_text(text: str) -> list[vv.SourceException]:
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "exceptions.csv"
        path.write_text(text, encoding="utf-8")
        return vv.load_source_exceptions(path)


class LoaderTest(unittest.TestCase):
    def test_loads_a_valid_row(self) -> None:
        self.assertEqual(load_text(HEADER + GOOD_ROW), [exc()])

    def test_repository_file_loads(self) -> None:
        loaded = vv.load_source_exceptions(PIPELINE / "source_exceptions.csv")
        self.assertEqual(len(loaded), 1)
        self.assertEqual((loaded[0].pdf_page, loaded[0].municipio, loaded[0].cod), (31, "TULTITLAN", "060"))
        self.assertEqual(loaded[0].published_value, "0.0")

    def test_rejects_wrong_header(self) -> None:
        with self.assertRaisesRegex(ValueError, "header"):
            load_text("pdf_page,municipio\n31,X\n")

    def test_rejects_bad_rows(self) -> None:
        bad = {
            "treatment": GOOD_ROW.replace("quarantine", "ignore"),
            "field": GOOD_ROW.replace("val_m2", "colour"),
            "date": GOOD_ROW.replace("2026-12-04", "04/12/2026"),
            "page": GOOD_ROW.replace("31,", "x,", 1),
            "cod": GOOD_ROW.replace("060", "60"),
            "zona": GOOD_ROW.replace(",01,", ",1,"),
            "kind": GOOD_ROW.replace(",area,", ",row,"),
            "value": GOOD_ROW.replace(",0.0,", ",abc,"),
            "evidence": GOOD_ROW.replace('"printed as 0.0"', ""),
        }
        for name, row in bad.items():
            with self.subTest(name), self.assertRaisesRegex(ValueError, name):
                load_text(HEADER + row)

    def test_rejects_duplicate_keys(self) -> None:
        with self.assertRaisesRegex(ValueError, "duplicate"):
            load_text(HEADER + GOOD_ROW + GOOD_ROW)


class V1ExceptionsTest(unittest.TestCase):
    def test_plain_check_v1_still_flags_the_zero(self) -> None:
        self.assertEqual(len(vv.check_v1([zero_area()], [])), 1)

    def test_documented_zero_is_reported_separately(self) -> None:
        res = vv.check_v1_with_exceptions([zero_area(), other_area()], [], [exc()])
        self.assertEqual(res.errors, [])
        self.assertEqual(len(res.exceptions), 1)
        self.assertIn("p31", res.exceptions[0])
        self.assertIn("val_m2 0.0", res.exceptions[0])

    def test_exception_does_not_hide_other_defects_of_the_record(self) -> None:
        res = vv.check_v1_with_exceptions([zero_area(cod="06")], [], [exc(cod="06")])
        self.assertEqual(len(res.errors), 1)
        self.assertIn("COD must be 3 digits", res.errors[0])

    def test_other_records_still_fail_v1(self) -> None:
        res = vv.check_v1_with_exceptions([zero_area(), other_area(val_m2=Decimal(0))], [], [exc()])
        self.assertEqual(len(res.errors), 1)
        self.assertIn("COD 004", res.errors[0])

    def test_value_that_differs_from_documented_is_an_error(self) -> None:
        res = vv.check_v1_with_exceptions([zero_area(val_m2=Decimal("-5"))], [], [exc()])
        self.assertEqual(res.exceptions, [])
        self.assertTrue(any("differs" in e and "0.0" in e for e in res.errors))

    def test_stale_exception_is_an_error(self) -> None:
        res = vv.check_v1_with_exceptions([other_area()], [], [exc()])
        self.assertTrue(any("matches no record" in e for e in res.errors))

    def test_exception_for_an_unscanned_page_is_ignored(self) -> None:
        res = vv.check_v1_with_exceptions([other_area(page=3)], [], [exc()])
        self.assertEqual((res.errors, res.exceptions), ([], []))

    def test_scanned_pages_can_be_given_explicitly(self) -> None:
        res = vv.check_v1_with_exceptions([], [], [exc()], scanned_pages={31})
        self.assertTrue(any("matches no record" in e for e in res.errors))

    def test_key_must_match_exactly(self) -> None:
        for change in (dict(zona="02"), dict(municipio="OTRO"), dict(page=32)):
            with self.subTest(change):
                res = vv.check_v1_with_exceptions([zero_area(**change)], [], [exc()], scanned_pages={31, 32})
                self.assertTrue(res.errors)
                self.assertEqual(res.exceptions, [])

    def test_result_is_immutable(self) -> None:
        with self.assertRaises(Exception):
            vv.check_v1_with_exceptions([], [], []).errors = ["x"]  # type: ignore[misc]


class QuarantineTest(unittest.TestCase):
    def test_split_returns_the_quarantined_row_untouched(self) -> None:
        zero, ok = zero_area(), other_area()
        loadable, quarantined = vv.split_quarantined([ok, zero], [exc()])
        self.assertEqual(loadable, [ok])
        self.assertEqual(quarantined, [zero])
        self.assertIs(quarantined[0], zero)
        self.assertEqual(quarantined[0].val_m2, Decimal("0.0"))

    def test_split_without_exceptions_loads_everything(self) -> None:
        recs = [zero_area(), other_area()]
        self.assertEqual(vv.split_quarantined(recs, []), (recs, []))

    def test_changed_value_is_not_quarantined(self) -> None:
        rec = zero_area(val_m2=Decimal("99"))
        self.assertEqual(vv.split_quarantined([rec], [exc()]), ([rec], []))

    def test_band_records_are_not_matched_by_area_exceptions(self) -> None:
        b = ev.BandRecord(municipio="TULTITLAN", vialidad="V", zona="01", manzanas=("001",), cod="060",
                          val_m2=Decimal("0.0"), page=31, line=5, pdf_sha256=SHA)
        self.assertEqual(vv.split_quarantined([b], [exc()]), ([b], []))


class RealPageTest(unittest.TestCase):
    def test_page_31_record_is_found_and_quarantined(self) -> None:
        text = (FIXTURES / "pdf_page_031_layout.txt").read_text(encoding="utf-8")
        areas, bands = ev.parse_page(text, 31, SHA)
        exceptions = vv.load_source_exceptions(PIPELINE / "source_exceptions.csv")
        loadable, quarantined = vv.split_quarantined(areas, exceptions)
        self.assertEqual(len(quarantined), 1)
        q = quarantined[0]
        self.assertEqual((q.municipio, q.zona, q.cod, q.area_type), ("TULTITLAN", "01", "060", "I2"))
        self.assertEqual((q.frente, q.fondo, q.area, q.val_m2), (40, 80, 3200, Decimal("0.0")))
        self.assertEqual(len(loadable), len(areas) - 1)
        res = vv.check_v1_with_exceptions(areas, bands, exceptions)
        self.assertEqual(res.errors, [])
        self.assertEqual(len(res.exceptions), 1)
