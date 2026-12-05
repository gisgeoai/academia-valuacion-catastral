#!/usr/bin/env python3
"""Extract land-value records from the text of a Decree 386 page.

`parse_page` is a pure function over the `pdftotext -layout` text of one page: no PDF reading,
no I/O. Every record keeps its page, its source line (1-based, within the page text) and the
sha256 of the source PDF (see data-pipeline/protocolo_validacion.md, traceability).
"""

from __future__ import annotations

import hashlib
import re
import subprocess
from dataclasses import dataclass, replace
from decimal import Decimal
from pathlib import Path

MUNICIPIO_LINE = re.compile(r"^\s*[A-ZÁÉÍÓÚÑ ]+$")
FOOTER_LINES = {"PERIÓDICO OFICIAL", "GACETA", "DEL GOBIERNO"}
MONEY = r"\d[\d,]*(?:\.\d+)?"
BAND_ROW = re.compile(
    r"^(?P<vialidad>[A-ZÁÉÍÓÚÑ].*?)\s+(?P<zona>\d{2})\s{2,}"
    r"(?P<manzanas>\d{3}(?:\s+\d{3})*)\s+(?P<cod>\d{3})\s+(?P<val_m2>" + MONEY + r")\s*$"
)


@dataclass(frozen=True)
class AreaRecord:
    municipio: str
    zona: str
    manzanas: tuple[str, ...]
    cod: str
    area_type: str
    frente: Decimal
    fondo: Decimal
    area: Decimal
    val_m2: Decimal
    page: int
    line: int
    pdf_sha256: str


@dataclass(frozen=True)
class BandRecord:
    municipio: str
    vialidad: str
    zona: str
    manzanas: tuple[str, ...]
    cod: str
    val_m2: Decimal
    page: int
    line: int
    pdf_sha256: str


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def pdf_page_text(pdf: Path, page: int) -> str:
    """Layout text of one PDF page (1-based), via poppler's pdftotext."""
    result = subprocess.run(
        ["pdftotext", "-f", str(page), "-l", str(page), "-layout", str(pdf), "-"],
        check=True,
        capture_output=True,
        text=True,
        encoding="utf-8",
    )
    return result.stdout


def to_decimal(text: str) -> Decimal:
    return Decimal(text.replace(",", ""))


def is_continuation(line: str) -> bool:
    tokens = line.split()
    return bool(tokens) and all(re.fullmatch(r"\d{3}", t) for t in tokens)


def parse_page(
    text: str, page_number: int, pdf_sha256: str
) -> tuple[list[AreaRecord], list[BandRecord]]:
    """Parse the layout text of one page into area records and band records."""
    areas: list[AreaRecord] = []
    bands: list[BandRecord] = []
    municipio = ""
    current: AreaRecord | BandRecord | None = None  # record that a continuation line extends

    def extend(record: AreaRecord | BandRecord, tokens: list[str]) -> AreaRecord | BandRecord:
        extended = replace(record, manzanas=record.manzanas + tuple(tokens))
        target = areas if isinstance(record, AreaRecord) else bands
        target[target.index(record)] = extended
        return extended

    for number, line in enumerate(text.splitlines(), start=1):
        tokens = line.split()
        band = BAND_ROW.match(line)
        if not municipio and MUNICIPIO_LINE.match(line) and line.strip() not in FOOTER_LINES:
            municipio = line.strip()
        elif len(tokens) >= 9 and re.fullmatch(r"\d{2}", tokens[0]) and re.fullmatch(MONEY, tokens[-1]):
            cod, letter, digit, frente, fondo, area, val_m2 = tokens[-7:]
            current = AreaRecord(
                municipio=municipio,
                zona=tokens[0],
                manzanas=tuple(tokens[1:-7]),
                cod=cod,
                area_type=letter + digit,
                frente=to_decimal(frente),
                fondo=to_decimal(fondo),
                area=to_decimal(area),
                val_m2=to_decimal(val_m2),
                page=page_number,
                line=number,
                pdf_sha256=pdf_sha256,
            )
            areas.append(current)
        elif band:
            current = BandRecord(
                municipio=municipio,
                vialidad=" ".join(band["vialidad"].split()),
                zona=band["zona"],
                manzanas=tuple(band["manzanas"].split()),
                cod=band["cod"],
                val_m2=to_decimal(band["val_m2"]),
                page=page_number,
                line=number,
                pdf_sha256=pdf_sha256,
            )
            bands.append(current)
        elif current is not None and is_continuation(line):
            current = extend(current, tokens)
        else:
            current = None
    return areas, bands
