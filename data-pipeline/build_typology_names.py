"""Names of the construction typologies of the 2027 table, from the Reglamento del Título Quinto.

Writes data/catalogs/2027/typology_names.csv with one row for each of the 119 typologies that Decree
386 prices (data/catalogs/2027/construction_unit_values.csv):

- code: use + class + category, e.g. HB3;
- name: the heading of its sheet in RCAT art. 48, as printed (e.g. «HABITACIONAL PRECARIA BAJA»);
- use_name, class_name: the name split into its use (first word, by the code's letter) and its class
  (what is left once the use and the category are taken out), for the pilot's selectors;
- rcat_page: page of the sheet in the PDF;
- structure, roof: the «Estructura» and «Techumbre» of the sheet, verbatim, as the glossary's brief
  description. Where a sheet has no «Estructura» (fences, pavements, a treatment plant), structure is
  «Estructura básica», or else the first field of the sheet with text (usually «Obra»). Read with pdftotext (poppler), whose
  text keeps words whole; the headings and pages come from the given text layer as before.

The text layer of the PDF prints five codes with a capital I for the digit 1 (IAI for IA1): they are
read through ERRATA, and every row is checked against the decree's category (BAJA, MEDIA, ALTA, MUY
ALTA) before it is written.

    python3 -I data-pipeline/build_typology_names.py --rcat <rglvig117 text layer .txt> --pdf <rglvig117.pdf>
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import re
import subprocess
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PRICED = ROOT / "data" / "catalogs" / "2027" / "construction_unit_values.csv"
OUTPUT = ROOT / "data" / "catalogs" / "2027" / "typology_names.csv"
RCAT_SHA256 = "9148c922329ff4f7309462bdd4ed6a17e6fde18a607b690f241b66c47eeb346d"

# Codes the text layer prints with a letter I in place of the digit 1 (checked against the PDF image).
ERRATA = {"IAI": "IA1", "IBI": "IB1", "ICI": "IC1", "IDI": "ID1", "IFI": "IF1"}

# Use of each first letter of the code (RCAT art. 48: «uso, clase y categoría»; CFEM art. 193 fr. II).
USES = {"H": "Habitacional", "C": "Comercial", "I": "Industrial", "Q": "Equipamiento", "E": "Especial"}

# The vida útil table of art. 48 fr. I starts here: below it, codes are table cells, not sheet headings.
END_OF_SHEETS = "TIPOLOGÍAS DE CONSTRUCCIÓN"

CATEGORY_WORDS = ("MUY ALTA", "BAJA", "MEDIA", "ALTA")


def plain(text: str) -> str:
    text = unicodedata.normalize("NFKD", text)
    return "".join(c for c in text if not unicodedata.combining(c)).upper()


def category_of(decree_category: str) -> str:
    """BAJA, MEDIA, ALTA or MUY ALTA, from the decree's category with its notes («BAJA (Malla…)»)."""
    head = plain(decree_category).split("(")[0].strip()
    for word in CATEGORY_WORDS:
        if head.startswith(word):
            return word
    raise ValueError(f"unknown category {decree_category!r}")


def is_page_furniture(line: str) -> bool:
    """A page mark, the running header of the PDF or its page number, between a code and its heading."""
    s = line.strip()
    return (
        s.startswith("<<<PAGE")
        or s.startswith("Publicada en el Periódico")
        or s.startswith("Última reforma")
        or s.startswith("REGLAMENTO DEL TÍTULO QUINTO")
        or s.startswith("ESTADO DE MÉXICO Y MUNICIPIOS")
        or s.isdigit()
    )


def sheets(text: str) -> dict[str, tuple[str, int]]:
    """Code → (heading, page) of each typology sheet of art. 48."""
    lines = text.replace("\r", "").split("\n")
    found: dict[str, tuple[str, int]] = {}
    page = 0
    started = False
    for i, line in enumerate(lines):
        mark = re.match(r"<<<PAGE (\d+)>>>", line)
        if mark:
            page = int(mark.group(1))
            continue
        s = line.strip()
        if s.startswith("Artículo 48."):
            started = True
        if not started:
            continue
        if s == END_OF_SHEETS:
            break
        code = ERRATA.get(s, s)
        if re.fullmatch(r"[HCIQE][A-Z]\d", code) and code not in found:
            j = i + 1
            sheet_page = page
            while not lines[j].strip() or is_page_furniture(lines[j]):
                turn = re.match(r"<<<PAGE (\d+)>>>", lines[j])
                if turn:
                    sheet_page = int(turn.group(1))
                j += 1
            found[code] = (re.sub(r"\s+", " ", lines[j].strip()), sheet_page)
    return found


def class_name(name: str, use_letter: str, category: str) -> str:
    """The heading without its use word and its category: «HABITACIONAL PRECARIA BAJA» → «Precaria»."""
    words = name.split()
    use_words = {"HABITACIONAL", "COMERCIAL", "INDUSTRIAL", "INDUSTRIA", "EQUIPAMIENTO", "ESPECIAL", "ESPECIALES"}
    rest = " ".join(words[1:]) if plain(words[0]) in use_words else name
    note = ""
    if "(" in rest:
        rest, note = rest.split("(", 1)
        note = " (" + note.strip()
    rest = rest.strip()
    if plain(note.strip()) == f"({category})":
        note = ""
    tail = plain(rest)
    if tail.endswith(" " + category):
        rest = rest[: -len(category) - 1]
    elif tail == category:
        rest = ""
    rest = rest.strip()
    label = (rest.capitalize() if rest else USES[use_letter]) + note.lower()
    return label


FIELD = re.compile(r"^([A-ZÁÉÍÓÚ][a-záéíóúñ]+(?: [a-záéíóúñ]+)*):\s*(.*)$")


def clean_sheet(body: str) -> list[str]:
    """The lines of a sheet without the running header, footer and page numbers."""
    out = []
    for line in body.replace("\f", "\n").split("\n"):
        s = line.strip()
        if is_page_furniture(s) or s.startswith("DENOMINADO") or s.startswith("ESTADO DE MÉXICO Y MUNICIPIOS"):
            continue
        out.append(s)
    return out


def fields(body: str) -> list[tuple[str, str]]:
    """«Name: text» fields of a sheet in order; a field runs until a blank line or the next field."""
    result: list[tuple[str, str]] = []
    current: list[str] | None = None
    for s in clean_sheet(body):
        m = FIELD.match(s)
        if m:
            current = [m.group(2)]
            result.append((m.group(1), ""))
        elif s == "":
            current = None
        elif current is not None:
            current.append(s)
        if current is not None and result:
            result[-1] = (result[-1][0], re.sub(r"\s+", " ", " ".join(current)).strip())
    return result


def descriptions(pdf_text: str) -> dict[str, tuple[str, str]]:
    """Code → (structure, roof), verbatim, from the pdftotext text of the sheets."""
    marks = [(m.start(), ERRATA.get(m.group(1), m.group(1))) for m in re.finditer(r"^\s*([HCIQE][A-Z][0-9I])\s*$", pdf_text, re.M)]
    out: dict[str, tuple[str, str]] = {}
    for k, (start, code) in enumerate(marks):
        if code in out:
            continue
        end = marks[k + 1][0] if k + 1 < len(marks) else len(pdf_text)
        fs = [(n, v) for n, v in fields(pdf_text[start:end]) if v]
        named = dict(fs)
        structure = named.get("Estructura") or named.get("Estructura básica") or next(
            (v for n, v in fs if n != "Obra e instalaciones básicas"), ""
        )
        out[code] = (structure, named.get("Techumbre", ""))
    return out


def pdf_sheets_text(pdf: Path) -> str:
    digest = hashlib.sha256(pdf.read_bytes()).hexdigest()
    if digest != RCAT_SHA256:
        raise ValueError(f"{pdf.name}: sha256 {digest} is not the recorded one")
    return subprocess.run(["pdftotext", "-f", "37", "-l", "200", str(pdf), "-"], check=True, capture_output=True, text=True).stdout


def build(rcat_text: str, pdf_text: str = "") -> list[dict[str, str]]:
    found = sheets(rcat_text)
    described = descriptions(pdf_text) if pdf_text else {}
    with PRICED.open(encoding="utf-8", newline="") as fh:
        priced = list(csv.DictReader(fh))
    rows = []
    for p in priced:
        code = p["code"]
        if code not in found:
            raise ValueError(f"{code}: no sheet in RCAT art. 48")
        name, page = found[code]
        category = category_of(p["category"])
        if category not in plain(name):
            raise ValueError(f"{code}: heading {name!r} does not carry the decree's category {category}")
        rows.append(
            {
                "code": code,
                "name": name,
                "use_name": USES[code[0]],
                "class_name": class_name(name, code[0], category),
                "category": category.capitalize() if category != "MUY ALTA" else "Muy alta",
                "rcat_page": str(page),
                "structure": described.get(code, ("", ""))[0],
                "roof": described.get(code, ("", ""))[1],
            }
        )
    return rows


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--rcat", required=True, type=Path, help="text layer of the Reglamento PDF")
    parser.add_argument("--pdf", required=True, type=Path, help="the Reglamento PDF, for pdftotext")
    args = parser.parse_args()
    rows = build(args.rcat.read_text(encoding="utf-8"), pdf_sheets_text(args.pdf))
    missing = [r["code"] for r in rows if not r["structure"]]
    if missing:
        raise ValueError(f"no structure read for {missing}")
    with OUTPUT.open("w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0]), lineterminator="\n")
        w.writeheader()
        w.writerows(rows)
    print(f"{len(rows)} typologies written to {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
