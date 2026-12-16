"""Tests for the validation of load_source_documents.py (standard library only, no database).

Run from the repository root:  python3 -m unittest discover -s data-pipeline/tests -v
"""

import copy
import csv
import io
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import load_source_documents as lsd  # noqa: E402


def documents() -> dict:
    return copy.deepcopy(lsd.read_index(lsd.REPO / lsd.INDEX_FILE)["documents"])


class PublishedIndexTest(unittest.TestCase):
    def test_index_is_valid(self):
        self.assertEqual(lsd.validate(documents()), [])

    def test_cfem_and_manual_are_registered(self):
        docs = documents()
        self.assertEqual(docs["CFEM"]["kind"], "code")
        self.assertEqual(docs["CFEM"]["published_on"], "1999-03-09")
        self.assertEqual(docs["Manual"]["kind"], "manual")
        self.assertEqual(docs["Manual"]["published_on"], "2024-05-29")
        self.assertTrue(all(d["in_source_document"] for d in docs.values()))

    def test_sha256_matches_the_ones_load_catalogs_registers(self):
        sql = (lsd.REPO / "data-pipeline/sql/load_catalogs.sql").read_text(encoding="utf-8")
        docs = documents()
        self.assertIn(docs["Decreto386"]["sha256"], sql)
        self.assertIn(docs["RCAT"]["sha256"], sql)


class ValidationTest(unittest.TestCase):
    def broken(self, key: str, **changes) -> list[str]:
        docs = documents()
        docs[key].update(changes)
        return lsd.validate(docs)

    def test_unknown_kind(self):
        self.assertTrue(any("kind" in e for e in self.broken("CFEM", kind="law")))

    def test_bad_date(self):
        self.assertTrue(any("published_on" in e for e in self.broken("Manual", published_on="29-05-2024")))

    def test_http_url(self):
        self.assertTrue(any("url" in e for e in self.broken("CFEM", url="http://example.org/a.pdf")))

    def test_bad_sha256(self):
        self.assertTrue(any("sha256" in e for e in self.broken("CFEM", sha256="ABC")))

    def test_empty_title(self):
        self.assertTrue(any("title" in e for e in self.broken("Manual", title="  ")))

    def test_duplicate_sha256(self):
        docs = documents()
        docs["Manual"]["sha256"] = docs["CFEM"]["sha256"]
        self.assertTrue(any("duplicate sha256" in e for e in lsd.validate(docs)))

    def test_missing_field(self):
        docs = documents()
        del docs["CFEM"]["kind"]
        self.assertTrue(any("kind" in e for e in lsd.validate(docs)))


class CsvTest(unittest.TestCase):
    def test_one_row_per_document_with_publication_in_title(self):
        rows = list(csv.DictReader(io.StringIO(lsd.to_csv(documents()))))
        self.assertEqual(len(rows), len(documents()))
        cfem = next(r for r in rows if r["kind"] == "code")
        self.assertTrue(cfem["title"].startswith("Código Financiero"))
        self.assertIn("(Gaceta del Gobierno, 9-mar-1999", cfem["title"])
        self.assertEqual(cfem["publisher"], lsd.PUBLISHER)
        self.assertEqual(list(rows[0]), lsd.CSV_HEADER)


if __name__ == "__main__":
    unittest.main()
