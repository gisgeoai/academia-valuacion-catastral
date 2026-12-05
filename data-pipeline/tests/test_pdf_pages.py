"""Tests for reading many PDF pages with a single pdftotext call (identical to one call per page)."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import build_land_values as bl  # noqa: E402
import extract_land_values as ev  # noqa: E402

REAL_PDF = next((p for p in bl.DEFAULT_PDFS if p.exists()), None)


class SplitPdfTextTest(unittest.TestCase):
    def test_form_feed_ends_each_page_and_the_last_piece_is_empty(self) -> None:
        text = "page A\n\x0cpage B\n\x0cpage C\n\x0c"
        self.assertEqual(ev.split_pdf_text(text, 3), {3: "page A\n\x0c", 4: "page B\n\x0c", 5: "page C\n\x0c"})

    def test_text_without_trailing_form_feed_keeps_the_last_page(self) -> None:
        self.assertEqual(ev.split_pdf_text("a\x0cb", 10), {10: "a\x0c", 11: "b"})

    def test_empty_text_has_no_pages(self) -> None:
        self.assertEqual(ev.split_pdf_text("", 1), {})


@unittest.skipUnless(REAL_PDF, "decree PDF not available")
class RealPdfReadTest(unittest.TestCase):
    def test_one_call_equals_one_call_per_page(self) -> None:
        many = ev.read_pdf_pages(REAL_PDF, 713, 716)
        self.assertEqual(sorted(many), [713, 714, 715, 716])
        for number, text in many.items():
            self.assertEqual(text, ev.pdf_page_text(REAL_PDF, number), number)


if __name__ == "__main__":
    unittest.main()
