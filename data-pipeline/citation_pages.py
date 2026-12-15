#!/usr/bin/env python3
"""Index of the official PDF page where each citation shown to students starts.

`code_citations` reads, without running any TypeScript, every (norma, referencia) the site and the
engine show: `Cita` literals and the helpers that build them, the glossary, the step lists and the
fixed labels of the sketch and the key. `check_index` confirms each anchor of
`data/sources/citation_pages.json` on its page, in the text layer of the backed-up PDF.

The page is always the one of the file the URL serves. When the backup is a different file with the
same pages (the Manual), the index records the offset, and the anchor is checked on the backup at
`page - backup_page_offset`.

Usage: python3 data-pipeline/citation_pages.py [--backup-root DIR]
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
INDEX = REPO / "data" / "sources" / "citation_pages.json"
BACKUP_ROOT = Path.home() / "dev" / "datos" / "fuentes-catastro"
NORMAS = ("CFEM", "RCAT", "Manual", "Decreto386")

# Files whose citations are shown to students (glob, relative to the repository).
CODE_GLOBS = (
    "packages/motor-valuacion/src/**/*.ts",
    "apps/web/src/content/**/*.ts",
    "apps/web/src/components/**/*.tsx",
)
GLOSSARY = "apps/web/src/content/glosario/terminos.json"

_LITERAL = re.compile(r"fuente:\s*'(\w+)',\s*referencia:\s*'([^']+)'")
# const manual = (referencia: string): Cita => ({ fuente: 'Manual', referencia: `IV.4.1.1 ${referencia}` });
_HELPER = re.compile(
    r"const\s+(\w+)\s*=\s*\((\w+):\s*string\):\s*Cita\s*=>\s*\(\{\s*fuente:\s*'(\w+)',\s*"
    r"referencia(?::\s*(?:`([^`$]*)\$\{\2\}`|\2))?\s*\}\)"
)
_STEP_NORM = re.compile(r"norma:\s*'(\w+)',\s*referencias:\s*'([^']+)'")
_MEASURE = re.compile(r"citaDelPredio:\s*'([^']+)'")
# A fixed label such as cita: 'Manual IV.4.1.1 núm. 6 · 29-may-2024' or cita: 'CFEM art. 179, fr. I'.
_LABEL = re.compile(r"cita:\s*'(CFEM|RCAT|Manual)\s+([^'·]+?)\s*(?:·[^']*)?'")


def citations_in_source(text: str) -> set[tuple[str, str]]:
    """The (norma, referencia) pairs a TypeScript source shows; "criterio" is left out (it has no PDF)."""
    found = {(m[1], m[2]) for m in _LITERAL.finditer(text)}
    for m in _HELPER.finditer(text):
        name, fuente, prefix = m[1], m[3], m[4] or ""
        found |= {(fuente, prefix + c[1]) for c in re.finditer(rf"\b{name}\('([^']+)'\)", text)}
        # name(`IV.4.1.1 núm. ${NUMERAL[factor]}`): one citation per value of the NUMERAL record.
        for c in re.finditer(rf"\b{name}\(`([^`$]*)\$\{{(\w+)\[\w+\]\}}`\)", text):
            record = re.search(rf"const\s+{c[2]}\b[^=]*=\s*\{{([^}}]*)\}}", text)
            values = re.findall(r"\w+:\s*'?([\w.]+)'?", record[1]) if record else []
            found |= {(fuente, prefix + c[1] + value) for value in values}
        # const cuarto = (n: number): Cita => manual(`IV.4.1, paso CUARTO, núm. ${n}`); cuarto(3)
        for w in re.finditer(rf"const\s+(\w+)\s*=\s*\((\w+):\s*number\):\s*Cita\s*=>\s*{name}\(`([^`$]*)\$\{{\2\}}`\)", text):
            found |= {(fuente, prefix + w[3] + n[1]) for n in re.finditer(rf"\b{w[1]}\((\d+)\)", text)}
    found |= {(m[1], m[2]) for m in _STEP_NORM.finditer(text)}
    found |= {("Manual", m[1]) for m in _MEASURE.finditer(text)}
    found |= {(m[1], m[2]) for m in _LABEL.finditer(text)}
    return {c for c in found if c[0] in NORMAS}


def code_citations(repo: Path = REPO) -> dict[tuple[str, str], list[str]]:
    """Every citation shown, with the files that show it."""
    used: dict[tuple[str, str], list[str]] = {}
    for pattern in CODE_GLOBS:
        for path in sorted(repo.glob(pattern)):
            if ".test." in path.name:
                continue
            for cita in citations_in_source(path.read_text(encoding="utf-8")):
                used.setdefault(cita, []).append(str(path.relative_to(repo)))
    glossary = repo / GLOSSARY
    if glossary.exists():
        groups = json.loads(glossary.read_text(encoding="utf-8"))["grupos"]
        for term in (t for g in groups for t in g["terminos"]):
            cita = term.get("cita") or {}
            if cita.get("norma") in NORMAS:
                used.setdefault((cita["norma"], cita["referencia"]), []).append(GLOSSARY)
    return used


def load_index(path: Path = INDEX) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def squash(text: str) -> str:
    """Whitespace collapsed to one space: layout mode splits lines and pads columns."""
    return re.sub(r"\s+", " ", text).strip()


def pdf_page_text(pdf: Path, page: int) -> str:
    """Layout text of one PDF page (1-based), via poppler's pdftotext."""
    result = subprocess.run(
        ["pdftotext", "-f", str(page), "-l", str(page), "-layout", str(pdf), "-"],
        check=True, capture_output=True, text=True, encoding="utf-8",
    )
    return result.stdout


def sha256_of(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def backup_page(document: dict, page: int) -> int:
    return page - document.get("backup_page_offset", 0)


def check_index(index: dict, backup_root: Path = BACKUP_ROOT) -> list[str]:
    """Problems found: anchors missing from their page, or backups whose sha256 changed.

    A document without a backup on this machine is not checked (it is listed in `unchecked`).
    """
    problems: list[str] = []
    texts: dict[tuple[str, int], str] = {}
    for key, document in index["documents"].items():
        pdf = backup_root / document["backup_file"] if document.get("backup_file") else None
        if pdf is None or not pdf.exists():
            continue
        if sha256_of(pdf) != document["backup_sha256"]:
            problems.append(f"{key}: backup sha256 differs from the index ({pdf})")
            continue
        for entry in (e for e in index["citations"] if e["norma"] == key and e["page"] is not None):
            page = backup_page(document, entry["page"])
            if (key, page) not in texts:
                texts[key, page] = squash(pdf_page_text(pdf, page))
            if squash(entry["anchor"]) not in texts[key, page]:
                problems.append(f"{key} {entry['referencia']!r}: anchor not on PDF page {entry['page']}")
    return problems


def unchecked(index: dict, backup_root: Path = BACKUP_ROOT) -> list[str]:
    return [key for key, d in index["documents"].items()
            if not d.get("backup_file") or not (backup_root / d["backup_file"]).exists()]


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--backup-root", type=Path, default=BACKUP_ROOT)
    args = parser.parse_args(argv)
    index = load_index()
    indexed = {(e["norma"], e["referencia"]) for e in index["citations"]}
    used = code_citations()
    missing = sorted(set(used) - indexed)
    for norma, referencia in missing:
        print(f"not indexed: {norma} {referencia!r} ({', '.join(used[norma, referencia])})")
    problems = check_index(index, args.backup_root)
    for problem in problems:
        print(problem)
    for key in unchecked(index, args.backup_root):
        print(f"skipped (no backup on this machine): {key}")
    status = Counter(e["status"] for e in index["citations"])
    print(f"{len(used)} citations shown, {len(index['citations'])} indexed: "
          + ", ".join(f"{count} {name}" for name, count in sorted(status.items())))
    return 1 if missing or problems else 0


if __name__ == "__main__":
    sys.exit(main())
