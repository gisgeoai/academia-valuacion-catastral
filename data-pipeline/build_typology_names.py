"""Names of the construction typologies of the 2027 table, from the Reglamento del Título Quinto.

Writes data/catalogs/2027/typology_names.csv with one row for each of the 119 typologies that Decree
386 prices (data/catalogs/2027/construction_unit_values.csv):

- code: use + class + category, e.g. HB3;
- name: the heading of its sheet in RCAT art. 48, as printed (e.g. «HABITACIONAL PRECARIA BAJA»);
- use_name, class_name: the name split into its use (first word, by the code's letter) and its class
  (what is left once the use and the category are taken out), for the pilot's selectors;
- rcat_page: page of the sheet in the PDF.

The text layer of the PDF prints five codes with a capital I for the digit 1 (IAI for IA1): they are
read through ERRATA, and every row is checked against the decree's category (BAJA, MEDIA, ALTA, MUY
ALTA) before it is written.

    python3 -I data-pipeline/build_typology_names.py --rcat <path to rglvig117_reglamento_titulo_quinto.txt>
"""

from __future__ import annotations

import argparse
import csv
import re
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


def build(rcat_text: str) -> list[dict[str, str]]:
    found = sheets(rcat_text)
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
            }
        )
    return rows


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--rcat", required=True, type=Path, help="text layer of the Reglamento PDF")
    args = parser.parse_args()
    rows = build(args.rcat.read_text(encoding="utf-8"))
    with OUTPUT.open("w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0]), lineterminator="\n")
        w.writeheader()
        w.writerows(rows)
    print(f"{len(rows)} typologies written to {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
