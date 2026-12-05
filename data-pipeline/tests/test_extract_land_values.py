"""Tests for extract_land_values.py (standard library only, no PDF needed).

The fixture is the `pdftotext -layout` text of Decree 386, PDF page 3 (public official text).

Run from the repository root:  python3 -m unittest discover -s data-pipeline/tests -v
"""

from __future__ import annotations

import sys
import tempfile
import unittest
from decimal import Decimal
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import extract_land_values as ev  # noqa: E402

FIXTURE = Path(__file__).resolve().parent / "fixtures" / "pdf_page_003_layout.txt"
FAKE_SHA = "0" * 64


def parse_fixture() -> tuple[list[ev.AreaRecord], list[ev.BandRecord]]:
    return ev.parse_page(FIXTURE.read_text(encoding="utf-8"), 3, FAKE_SHA)


def area_by_cod(areas: list[ev.AreaRecord], cod: str, zona: str = "01") -> ev.AreaRecord:
    return next(a for a in areas if a.cod == cod and a.zona == zona)


class ControlRecordTest(unittest.TestCase):
    """First control record of protocolo_validacion.md section 5 (Cuautitlan, zona 01, COD 004)."""

    def test_first_area_record_matches_the_printed_page(self) -> None:
        areas, _ = parse_fixture()
        first = area_by_cod(areas, "004")
        self.assertEqual(first.zona, "01")
        self.assertEqual(first.area_type, "H3")
        self.assertEqual(first.frente, Decimal("7"))
        self.assertEqual(first.fondo, Decimal("15"))
        self.assertEqual(first.area, Decimal("105"))
        self.assertEqual(first.val_m2, Decimal("3263.00"))
        self.assertEqual(first.page, 3)
        self.assertEqual(first.pdf_sha256, FAKE_SHA)

    def test_manzanas_are_joined_across_the_continuation_line(self) -> None:
        areas, _ = parse_fixture()
        manzanas = area_by_cod(areas, "004").manzanas
        self.assertEqual(len(manzanas), 19 + 16)
        self.assertEqual(manzanas[0], "019")
        self.assertEqual(manzanas[18], "359")  # last of the first line
        self.assertEqual(manzanas[19], "360")  # first of the continuation line
        self.assertEqual(manzanas[-1], "375")

    def test_line_is_the_one_based_source_line_of_the_record(self) -> None:
        text = FIXTURE.read_text(encoding="utf-8")
        areas, _ = ev.parse_page(text, 3, FAKE_SHA)
        first = area_by_cod(areas, "004")
        self.assertTrue(text.splitlines()[first.line - 1].rstrip().endswith("3,263.00"))


AREA_CODS = {
    "01": ["004", "005", "008", "011", "012", "019", "020", "021", "022", "023", "032", "052", "059"],
    "02": ["002"],
}


class AreaRecordsTest(unittest.TestCase):
    def test_page_has_14_area_records_with_the_expected_codes(self) -> None:
        areas, _ = parse_fixture()
        self.assertEqual(len(areas), 14)
        for zona, cods in AREA_CODS.items():
            self.assertEqual(sorted(a.cod for a in areas if a.zona == zona), cods)

    def test_v2_area_equals_frente_times_fondo(self) -> None:
        areas, _ = parse_fixture()
        for a in areas:
            self.assertEqual(a.area, a.frente * a.fondo, f"COD {a.cod}")

    def test_thousands_commas_are_removed(self) -> None:
        areas, _ = parse_fixture()
        glued = area_by_cod(areas, "011")  # '... 100 300 30,000 2,888.00'
        self.assertEqual(glued.area, Decimal("30000"))
        self.assertEqual(glued.val_m2, Decimal("2888.00"))
        self.assertEqual(area_by_cod(areas, "012").area, Decimal("120000"))

    def test_three_line_manzana_block_is_merged(self) -> None:
        areas, _ = parse_fixture()
        manzanas = area_by_cod(areas, "008").manzanas
        self.assertEqual(len(manzanas), 19 + 19 + 4)
        self.assertEqual(manzanas[0], "027")
        self.assertEqual(manzanas[-2:], ("280", "302"))

    def test_municipio_name_is_read_from_the_page(self) -> None:
        areas, _ = parse_fixture()
        self.assertTrue(all(a.municipio == "CUAUTITLAN" for a in areas))


def band_by_cod(bands: list[ev.BandRecord], cod: str) -> ev.BandRecord:
    return next(b for b in bands if b.cod == cod)


class BandRecordsTest(unittest.TestCase):
    def test_page_has_4_bands_and_18_records(self) -> None:
        areas, bands = parse_fixture()
        self.assertEqual(sorted(b.cod for b in bands), ["306", "307", "308", "324"])
        self.assertEqual(len(areas) + len(bands), 18)

    def test_vialidad_keeps_its_digits_and_collapses_spaces(self) -> None:
        _, bands = parse_fixture()
        for cod in ("307", "308"):
            band = band_by_cod(bands, cod)
            self.assertEqual(band.vialidad, "AVENIDA 20 DE NOVIEMBRE")
            self.assertEqual(band.zona, "01")
        self.assertEqual(band_by_cod(bands, "306").vialidad, "AVENIDA DE LOS FRESNOS")

    def test_band_values_and_metadata(self) -> None:
        _, bands = parse_fixture()
        joya = band_by_cod(bands, "324")
        self.assertEqual((joya.zona, joya.val_m2), ("02", Decimal("3146.00")))
        self.assertEqual(band_by_cod(bands, "306").val_m2, Decimal("3411.00"))
        for b in bands:
            self.assertEqual((b.municipio, b.page, b.pdf_sha256), ("CUAUTITLAN", 3, FAKE_SHA))

    def test_band_continuation_line_merges_into_the_band_above(self) -> None:
        _, bands = parse_fixture()
        fresnos = band_by_cod(bands, "306").manzanas
        self.assertEqual(len(fresnos), 13 + 7)
        self.assertEqual(fresnos[0], "028")
        self.assertEqual(fresnos[13], "265")
        self.assertEqual(fresnos[-1], "280")
        self.assertEqual(band_by_cod(bands, "308").manzanas, ("217", "218"))  # no leak from 306
        self.assertEqual(band_by_cod(bands, "307").manzanas, ("119",))

    def test_band_line_points_to_the_first_source_line(self) -> None:
        text = FIXTURE.read_text(encoding="utf-8")
        _, bands = ev.parse_page(text, 3, FAKE_SHA)
        self.assertIn("FRESNOS", text.splitlines()[band_by_cod(bands, "306").line - 1])


class NoiseTest(unittest.TestCase):
    def test_every_record_has_a_three_digit_cod_and_manzanas(self) -> None:
        areas, bands = parse_fixture()
        for r in [*areas, *bands]:
            self.assertRegex(r.cod, r"^\d{3}$")
            self.assertTrue(r.manzanas, f"COD {r.cod}")

    def test_noise_only_page_yields_no_records(self) -> None:
        noise = (
            "      Miércoles 2 de diciembre de 2026      Sección Segunda      Tomo: CCXXII No. 101\n\n"
            " CUAUTITLAN\n"
            "ZONA MANZANAS    COD Tipo Frente Fondo Área Val m2\n"
            "                 PERIÓDICO OFICIAL\n   GACETA\n  DEL GOBIERNO\n"
            "  Gobierno del Estado de México\n      3\n\f"
        )
        self.assertEqual(ev.parse_page(noise, 3, FAKE_SHA), ([], []))

    def test_orphan_continuation_line_is_not_a_record(self) -> None:
        self.assertEqual(ev.parse_page(" CUAUTITLAN\n        360 361 362\n", 3, FAKE_SHA), ([], []))


class HelpersTest(unittest.TestCase):
    def test_sha256_file_matches_a_known_vector(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "x.bin"
            path.write_bytes(b"abc")
            self.assertEqual(
                ev.sha256_file(path),
                "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
            )

    def test_pdf_page_text_calls_pdftotext_for_one_page_in_layout_mode(self) -> None:
        done = mock.Mock(stdout="page text")
        with mock.patch.object(ev.subprocess, "run", return_value=done) as run:
            self.assertEqual(ev.pdf_page_text(Path("decree.pdf"), 3), "page text")
        self.assertEqual(
            run.call_args.args[0],
            ["pdftotext", "-f", "3", "-l", "3", "-layout", "decree.pdf", "-"],
        )
        self.assertTrue(run.call_args.kwargs["check"])


if __name__ == "__main__":
    unittest.main()
