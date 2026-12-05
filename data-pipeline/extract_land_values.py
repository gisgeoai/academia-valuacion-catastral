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
from collections.abc import Iterable, Mapping
from dataclasses import dataclass, replace
from decimal import Decimal
from pathlib import Path

MUNICIPIO_LINE = re.compile(r"^\s*[A-ZÁÉÍÓÚÑ ]+$")
FOOTER_LINES = {"PERIÓDICO OFICIAL", "GACETA", "DEL GOBIERNO"}
MUNICIPIO_MARKER = re.compile(
    r"^\s*MUNICIPIO:\s+(?P<name>[A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ .'-]*?)\s+CODIGO:\s+(?P<code>\d{3})\s*$", re.M
)
TABLE_TITLE = re.compile(
    r"Á\s+R\s+E\s+A\s+H\s+O\s+M\s+O\s+G\s+É\s+N\s+E\s+A|B\s+A\s+N\s+D\s+A\s+D\s+E\s+V\s+A\s+L\s+O\s+R|^\s*ZONA\s+MANZANAS"
)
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
    municipio_code: str | None = None
    spill: tuple[tuple[int, int], ...] = ()  # (page, line) of manzana lines that continue it on later pages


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
    municipio_code: str | None = None
    spill: tuple[tuple[int, int], ...] = ()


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


def is_area_row(tokens: list[str]) -> bool:
    """A homogeneous-area data row: zone, manzanas, COD, then Tipo letter, Tipo digit and 4 numbers.

    The COD is not checked here so a malformed one (e.g. '-') still yields a record that V1 reports.
    """
    return (
        len(tokens) >= 9
        and re.fullmatch(r"\d{2}", tokens[0]) is not None
        and re.fullmatch(MONEY, tokens[-1]) is not None
        and re.fullmatch(r"[A-Z]", tokens[-6]) is not None
        and re.fullmatch(r"[1-9]", tokens[-5]) is not None
    )


def is_extra_zone_line(tokens: list[str]) -> bool:
    """A zone that shares the COD/values of the row above: 2-digit zone followed only by manzanas."""
    return (
        len(tokens) >= 2
        and re.fullmatch(r"\d{2}", tokens[0]) is not None
        and all(re.fullmatch(r"\d{3}", t) for t in tokens[1:])
    )


def parse_page(
    text: str,
    page_number: int,
    pdf_sha256: str,
    carry: tuple[str, str] | None = None,
) -> tuple[list[AreaRecord], list[BandRecord]]:
    """Parse the layout text of one page into area records and band records.

    `carry` is the (name, code) in force at the end of the previous page; it is used only when
    the page header names that same municipality.
    """
    return _parse_page(text, page_number, pdf_sha256, carry).records()


@dataclass(frozen=True)
class _PageResult:
    areas: list[AreaRecord]
    bands: list[BandRecord]
    municipio: str
    code: str | None
    tail: AreaRecord | BandRecord | None  # last record, still open to a continuation on the next page
    top_lines: list[tuple[int, list[str]]]  # (line, manzanas) before any table on the page

    def records(self) -> tuple[list[AreaRecord], list[BandRecord]]:
        return self.areas, self.bands


def _parse_page(text: str, page_number: int, pdf_sha256: str, carry: tuple[str, str] | None) -> _PageResult:
    areas: list[AreaRecord] = []
    bands: list[BandRecord] = []
    municipio = ""
    code: str | None = None
    current: AreaRecord | BandRecord | None = None  # record that a continuation line extends
    anchor: AreaRecord | None = None  # last data row of the block: extra zones copy its values
    tail: AreaRecord | BandRecord | None = None  # survives footers; only a new table title ends it
    top_open = True  # no table seen yet: a manzana-only line continues the previous page's last row
    top_lines: list[tuple[int, list[str]]] = []

    def extend(record: AreaRecord | BandRecord, tokens: list[str]) -> AreaRecord | BandRecord:
        extended = replace(record, manzanas=record.manzanas + tuple(tokens))
        target = areas if isinstance(record, AreaRecord) else bands
        target[target.index(record)] = extended
        return extended

    for number, line in enumerate(text.splitlines(), start=1):
        tokens = line.split()
        band = BAND_ROW.match(line)
        marker = MUNICIPIO_MARKER.match(line)
        if TABLE_TITLE.search(line) or marker:
            tail, top_open = None, False
        if marker:
            # Municipality changes mid-page: later rows belong to the new one; no row continues
            # across the marker.
            municipio, code = marker["name"], marker["code"]
            current = anchor = None
        elif not municipio and MUNICIPIO_LINE.match(line) and line.strip() not in FOOTER_LINES:
            municipio = line.strip()
            if carry and carry[0] == municipio:
                code = carry[1]
        elif is_area_row(tokens):
            cod, letter, digit, frente, fondo, area, val_m2 = tokens[-7:]
            current = tail = AreaRecord(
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
                municipio_code=code,
            )
            anchor, top_open = current, False
            areas.append(current)
        elif anchor is not None and is_extra_zone_line(tokens):
            current = tail = replace(anchor, zona=tokens[0], manzanas=tuple(tokens[1:]), line=number)
            areas.append(current)
        elif band:
            current = tail = BandRecord(
                municipio=municipio,
                vialidad=" ".join(band["vialidad"].split()),
                zona=band["zona"],
                manzanas=tuple(band["manzanas"].split()),
                cod=band["cod"],
                val_m2=to_decimal(band["val_m2"]),
                page=page_number,
                line=number,
                pdf_sha256=pdf_sha256,
                municipio_code=code,
            )
            anchor, top_open = None, False
            bands.append(current)
        elif current is not None and is_continuation(line):
            current = tail = extend(current, tokens)
        elif top_open and is_continuation(line):
            top_lines.append((number, tokens))
        else:
            current = anchor = None
    return _PageResult(areas, bands, municipio, code, tail, top_lines)


def parse_pages(
    pages: Mapping[int, str] | Iterable[tuple[int, str]], pdf_sha256: str
) -> list[AreaRecord | BandRecord]:
    """Parse consecutive pages in page order, carrying the municipality marker across pages.

    A page without marker (e.g. page 9, header COYOTEPEC) inherits the code from the previous
    page only if the header names the same municipality; otherwise the code stays None.

    A manzana-only line at the top of a page, before any table title, continues the last row of
    the previous page (PDF pages 16, 44, 715): it is appended to that record and its (page, line)
    is kept in `spill`. Pages with no table (construction tables, from PDF page 722) are skipped.

    An area box that overflows a page is printed again at the top of the next page with the same
    zone, COD and values (PDF pages 13/14, 52/53, 398/399): the two pieces are merged into one
    record, the second piece's row (page, line) kept in `spill` (see `_continues_area`).
    """
    items = sorted(pages.items() if isinstance(pages, Mapping) else pages)
    records: list[AreaRecord | BandRecord] = []
    carry: tuple[str, str] | None = None
    tail: AreaRecord | BandRecord | None = None
    for number, text in items:
        page = _parse_page(text, number, pdf_sha256, carry)
        has_tables = bool(page.areas or page.bands)  # a page without tables only has a page number
        for line, tokens in page.top_lines if tail is not None and has_tables else ():
            joined = replace(tail, manzanas=tail.manzanas + tuple(tokens), spill=tail.spill + ((number, line),))
            records[_index_of(records, tail)] = tail = joined
        areas, page_tail = page.areas, page.tail
        if isinstance(tail, AreaRecord) and _continues_area(tail, _first_record(page)):
            piece = areas[0]
            merged = replace(
                tail, manzanas=tail.manzanas + piece.manzanas, spill=tail.spill + ((number, piece.line),) + piece.spill
            )
            records[_index_of(records, tail)] = merged
            areas = areas[1:]
            page_tail = merged if page_tail is piece else page_tail
        records.extend([*areas, *page.bands])
        carry = (page.municipio, page.code) if page.code else None
        tail = page_tail
    return records


def _first_record(page: _PageResult) -> AreaRecord | BandRecord | None:
    """The record that starts first on the page (by line), area or band."""
    return min([*page.areas, *page.bands], key=lambda r: r.line, default=None)


def _continues_area(tail: AreaRecord, first: AreaRecord | BandRecord | None) -> bool:
    """True when `first` is the rest of `tail`, whose box overflowed onto the next page.

    The page repeats the title and prints the same municipality, zone, COD and values as its very
    first record (PDF pages 13/14, 52/53, 398/399). Only then are the two pieces one record, and only
    if their manzanas do not overlap; any difference in a value keeps them apart for V4 to report.
    """
    return (
        isinstance(first, AreaRecord)
        and all(getattr(first, f) == getattr(tail, f) for f in _SAME_RECORD_FIELDS)
        and not set(first.manzanas) & set(tail.manzanas)
    )


_SAME_RECORD_FIELDS = ("municipio", "zona", "cod", "area_type", "frente", "fondo", "area", "val_m2")


def _index_of(records: list[AreaRecord | BandRecord], record: AreaRecord | BandRecord) -> int:
    return next(i for i, r in enumerate(records) if r is record)


@dataclass(frozen=True)
class MunicipalityExtraction:
    """Records of one municipality plus the records of other municipalities seen in the pages."""

    areas: list[AreaRecord]
    bands: list[BandRecord]
    rejected: list[AreaRecord | BandRecord]


def extract_municipality(
    pages: Mapping[int, str] | Iterable[tuple[int, str]], name: str, pdf_sha256: str
) -> MunicipalityExtraction:
    """All area and band records of `name` (as printed, upper case) across the given pages.

    Pure: takes page texts. Records attributed to any other municipality (a page range that
    overshoots, or a mid-page change) are returned in `rejected` so the caller can flag them.
    """
    result = MunicipalityExtraction([], [], [])
    for record in parse_pages(pages, pdf_sha256):
        if record.municipio != name:
            result.rejected.append(record)
        elif isinstance(record, AreaRecord):
            result.areas.append(record)
        else:
            result.bands.append(record)
    return result


@dataclass(frozen=True)
class MunicipalityRange:
    """First and last PDF page on which a municipality (name as printed in the decree) appears.

    Neighbouring municipalities share a page when the change happens in the middle of it.
    """

    name: str
    first: int
    last: int


def page_municipality_names(text: str) -> list[str]:
    """Names printed on one page, in reading order: the header name, then every `MUNICIPIO:` marker."""
    names: list[str] = []
    header_seen = False
    for line in text.splitlines():
        marker = MUNICIPIO_MARKER.match(line)
        if marker:
            header_seen = True
            names.append(marker["name"])
        elif not header_seen and MUNICIPIO_LINE.match(line) and line.strip() and line.strip() not in FOOTER_LINES:
            header_seen = True
            names.append(line.strip())
    return names


def detect_ranges(pages: Mapping[int, str]) -> list[MunicipalityRange]:
    """Page range of every municipality that has table records, in page order.

    A municipality's pages are those where its records appear or where its name is printed as the page
    header or in a `MUNICIPIO:` marker (headers of pages without tables, such as TRANSITORIOS, are not
    municipalities). Raises ValueError if the pages of one municipality are not consecutive or if two
    municipalities overlap on more than one page: the decree is then not laid out as the pipeline assumes.
    """
    known = {r.municipio for r in parse_pages(pages, "0" * 64)}
    for text in pages.values():
        known.update(m["name"] for m in MUNICIPIO_MARKER.finditer(text))
    seen: dict[str, set[int]] = {}
    for number, text in pages.items():
        for name in page_municipality_names(text):
            if name in known:
                seen.setdefault(name, set()).add(number)
    for record in parse_pages(pages, "0" * 64):
        seen.setdefault(record.municipio, set()).add(record.page)
    ranges = []
    for name, numbers in seen.items():
        first, last = min(numbers), max(numbers)
        if numbers != set(range(first, last + 1)):
            raise ValueError(f"{name}: pages {sorted(numbers)} are not consecutive")
        ranges.append(MunicipalityRange(name, first, last))
    ranges.sort(key=lambda r: (r.first, r.last, r.name))
    for before, after in zip(ranges, ranges[1:]):
        if after.first < before.last:
            raise ValueError(f"{before.name} (pages {before.first}-{before.last}) overlaps {after.name} (pages {after.first}-{after.last})")
    return ranges


def split_pdf_text(text: str, first: int) -> dict[int, str]:
    """Split the output of one pdftotext call into pages: a form feed ends each page (and stays with it)."""
    pieces = text.split("\f")
    pages = {first + i: piece + "\f" for i, piece in enumerate(pieces[:-1])}
    if pieces[-1]:  # no form feed after the last page
        pages[first + len(pieces) - 1] = pieces[-1]
    return pages


def read_pdf_pages(pdf: Path, first: int, last: int) -> dict[int, str]:
    """Thin I/O helper: layout text of pages first..last (inclusive, 1-based) from a single pdftotext call.

    Gives the same text per page as `pdf_page_text`, in seconds instead of minutes for the whole decree.
    """
    result = subprocess.run(
        ["pdftotext", "-f", str(first), "-l", str(last), "-layout", str(pdf), "-"],
        check=True,
        capture_output=True,
        text=True,
        encoding="utf-8",
    )
    return split_pdf_text(result.stdout, first)
