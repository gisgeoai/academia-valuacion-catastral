"""Tests for the citation → official PDF page index (data/sources/citation_pages.json).

The anchors are re-checked on the backed-up PDFs; those tests are skipped without the backups.
"""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import citation_pages as cp  # noqa: E402

INDEX = cp.load_index()
HAS_BACKUPS = all((cp.BACKUP_ROOT / d["backup_file"]).exists() for d in INDEX["documents"].values())


class CitationsInSourceTest(unittest.TestCase):
    def test_literal_cita(self) -> None:
        text = "const A: Cita = { fuente: 'CFEM', referencia: 'art. 191, segundo párrafo' };"
        self.assertEqual(cp.citations_in_source(text), {("CFEM", "art. 191, segundo párrafo")})

    def test_criterio_has_no_pdf(self) -> None:
        text = "const P: Cita = { fuente: 'criterio', referencia: 'docs/reglas-valuacion.md §5' };"
        self.assertEqual(cp.citations_in_source(text), set())

    def test_helper_with_prefix(self) -> None:
        text = (
            "const manual = (referencia: string): Cita => ({ fuente: 'Manual', referencia: `IV.4.1.1 ${referencia}` });\n"
            "const X = manual('núm. 1');"
        )
        self.assertEqual(cp.citations_in_source(text), {("Manual", "IV.4.1.1 núm. 1")})

    def test_helper_with_shorthand_property(self) -> None:
        text = (
            "const cfem = (referencia: string): Cita => ({ fuente: 'CFEM', referencia });\n"
            "cita: cfem('art. 199'),"
        )
        self.assertEqual(cp.citations_in_source(text), {("CFEM", "art. 199")})

    def test_helper_called_with_a_template_over_a_record(self) -> None:
        text = (
            "const manual = (referencia: string): Cita => ({ fuente: 'Manual', referencia });\n"
            "const NUMERAL: Readonly<Record<F, number>> = {\n  frente: 1,\n  fondo: 2,\n};\n"
            "const citaDe = (f: F): Cita => manual(`IV.4.1.1 núm. ${NUMERAL[f]}`);"
        )
        self.assertEqual(cp.citations_in_source(text), {("Manual", "IV.4.1.1 núm. 1"), ("Manual", "IV.4.1.1 núm. 2")})

    def test_step_norms_measure_and_fixed_labels(self) -> None:
        text = (
            "{ norma: 'CFEM', referencias: 'art. 190', paraQue: 'x' },\n"
            "citaDelPredio: 'IV.4.1.2 núm. 2',\n"
            "cita: 'Manual IV.4.1.1 núm. 6 · 29-may-2024',\n"
            "cita: 'CFEM art. 179, fr. I',\n"
        )
        self.assertEqual(
            cp.citations_in_source(text),
            {("CFEM", "art. 190"), ("Manual", "IV.4.1.2 núm. 2"), ("Manual", "IV.4.1.1 núm. 6"), ("CFEM", "art. 179, fr. I")},
        )


class IndexShapeTest(unittest.TestCase):
    def test_every_citation_shown_has_an_entry(self) -> None:
        indexed = {(e["norma"], e["referencia"]) for e in INDEX["citations"]}
        missing = sorted(set(cp.code_citations()) - indexed)
        self.assertEqual(missing, [], "add these citations to data/sources/citation_pages.json")

    def test_finds_citations_in_every_kind_of_source(self) -> None:
        used = cp.code_citations()
        self.assertGreater(len(used), 40)
        files = {f for paths in used.values() for f in paths}
        self.assertIn(cp.GLOSSARY, files)
        self.assertIn("packages/motor-valuacion/src/ejercicio-ubicar.ts", files)
        self.assertIn("apps/web/src/content/simulador/guias.ts", files)

    def test_entries_are_unique(self) -> None:
        keys = [(e["norma"], e["referencia"]) for e in INDEX["citations"]]
        self.assertEqual(len(keys), len(set(keys)))

    def test_pages_fall_inside_the_served_file(self) -> None:
        for e in INDEX["citations"]:
            with self.subTest(e["referencia"]):
                self.assertIn(e["norma"], INDEX["documents"])
                self.assertIn(e["status"], {"verified", "not_verified", "per_record"})
                if e["status"] == "verified":
                    self.assertTrue(e["anchor"])
                    self.assertGreaterEqual(e["page"], 1)
                    self.assertLessEqual(e["page"], INDEX["documents"][e["norma"]]["pages"])
                else:
                    self.assertIsNone(e["page"], "a page that was not verified must not be given")

    def test_documents_carry_url_and_sha256(self) -> None:
        for key, d in INDEX["documents"].items():
            with self.subTest(key):
                self.assertTrue(d["url"].startswith("https://legislacion.edomex.gob.mx/"))
                self.assertRegex(d["sha256"], r"^[0-9a-f]{64}$")
                if d["backup_page_offset"] == 0:
                    self.assertEqual(d["backup_sha256"], d["sha256"], "same pages require the same file")


@unittest.skipUnless(HAS_BACKUPS, "official PDF backups not on this machine")
class AnchorsOnBackedUpPdfTest(unittest.TestCase):
    def test_every_anchor_is_on_its_page(self) -> None:
        self.assertEqual(cp.check_index(INDEX), [])

    def test_a_wrong_page_is_reported(self) -> None:
        entry = next(e for e in INDEX["citations"] if e["referencia"] == "art. 198 Bis")
        broken = {**INDEX, "citations": [{**entry, "page": entry["page"] - 1}]}
        self.assertEqual(len(cp.check_index(broken)), 1)

    def test_the_manual_is_checked_through_its_offset(self) -> None:
        entry = next(e for e in INDEX["citations"] if e["referencia"] == "IV.4.1.1 núm. 6, párrafo final")
        manual = INDEX["documents"]["Manual"]
        self.assertEqual(cp.backup_page(manual, entry["page"]), entry["page"] - 3)
        self.assertEqual(cp.check_index({**INDEX, "citations": [entry]}), [])


if __name__ == "__main__":
    unittest.main()
