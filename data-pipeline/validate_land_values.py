#!/usr/bin/env python3
"""Pure validation checks V1-V4 for extracted land-value records (protocolo_validacion.md).

V1-V3 return a list of problem strings (empty = passed); V4 returns a V4Result with separate errors
(block) and warnings (logged). Nothing is fixed or dropped here: published PDF values are reported,
never corrected.
"""

from __future__ import annotations

import csv
import re
import statistics
from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal, InvalidOperation
from pathlib import Path

from extract_land_values import MUNICIPIO_MARKER, AreaRecord, BandRecord, is_continuation

AREA_TITLE = re.compile(r"Á\s+R\s+E\s+A\s+H\s+O\s+M\s+O\s+G\s+É\s+N\s+E\s+A")
BAND_TITLE = re.compile(r"B\s+A\s+N\s+D\s+A\s+D\s+E\s+V\s+A\s+L\s+O\s+R")
ZONE_START = re.compile(r"^ ?\d{2} {2,}\d{3}(?:\s|$)")
AREA_TYPE = re.compile(r"^[A-Z][1-9]$")
NOISE = re.compile(r"^\s*(Miércoles|ZONA\s+MANZANAS|Gobierno del Estado|PERIÓDICO OFICIAL|GACETA|DEL GOBIERNO)")
HEADER_QUOTE = re.compile(r'^\s*("2026\. Año del Humanismo|el Estado No\. 101\s*$|de México"\s*$)')
MIN_OUTLIER_SAMPLE = 10


def _where(record: AreaRecord | BandRecord) -> str:
    return f"p{record.page} line {record.line}"


def _kind(record: AreaRecord | BandRecord) -> str:
    return "area" if isinstance(record, AreaRecord) else "band"


def _v1_record_problems(r: AreaRecord | BandRecord) -> tuple[list[str], list[str]]:
    """V1 problems of one record as (val_m2 problems, all other problems)."""
    where = f"{_where(r)} {_kind(r)} COD {r.cod}"
    value_problems: list[str] = []
    problems: list[str] = []
    if not re.fullmatch(r"\d{3}", r.cod):
        problems.append(f"{where}: COD must be 3 digits")
    if not re.fullmatch(r"\d{2}", r.zona):
        problems.append(f"{where}: zona '{r.zona}' must be 2 digits")
    if r.val_m2 <= 0:
        value_problems.append(f"{where}: val_m2 {r.val_m2} must be > 0")
    if not r.manzanas or not all(re.fullmatch(r"\d{3}", m) for m in r.manzanas):
        problems.append(f"{where}: manzanas missing or not 3 digits: {r.manzanas}")
    if isinstance(r, AreaRecord):
        if not AREA_TYPE.fullmatch(r.area_type):
            problems.append(f"{where}: tipo '{r.area_type}' does not match [A-Z][1-9]")
    elif not r.vialidad.strip():
        problems.append(f"{where}: empty vialidad")
    return value_problems, problems


def check_v1(areas: Sequence[AreaRecord], bands: Sequence[BandRecord]) -> list[str]:
    """Structure: field formats and positive values (no source exceptions applied)."""
    problems: list[str] = []
    for r in [*areas, *bands]:
        value_problems, other = _v1_record_problems(r)
        problems.extend(other)
        problems.extend(value_problems)
    return problems


def check_v2(areas: Sequence[AreaRecord]) -> list[str]:
    """Internal arithmetic: area == frente x fondo."""
    return [
        f"{_where(a)} area COD {a.cod}: {a.frente} x {a.fondo} = {a.frente * a.fondo}, printed {a.area}"
        for a in areas
        if a.area != a.frente * a.fondo
    ]


def _above_footer(lines: list[str], i: int) -> bool:
    """True when the next non-blank line after line `i` (1-based) is the page footer."""
    following = next((ln for ln in lines[i:] if ln.strip()), "")
    return following.strip().startswith("PERIÓDICO OFICIAL")


def zone_start_lines(text: str) -> list[int]:
    """1-based lines that start an area zone: independent of the parser (own pattern, no shared regex).

    A line that begins (after at most one space) with a 2-digit zone, two or more spaces and a
    3-digit manzana. Band rows begin with a street type, band and manzana continuations are indented
    and start with 3 digits, headers and footers have no such prefix.
    """
    return [i for i, ln in enumerate(text.splitlines(), 1) if ZONE_START.match(ln)]


def check_v3(
    text: str, page: int, areas: Sequence[AreaRecord], bands: Sequence[BandRecord]
) -> list[str]:
    """Completeness of one page, independent of the parser's own row regexes.

    - area records on the page == lines that start a zone (one title may head several zones, so
      titles are only an upper bound: titles <= area records);
    - every band title block has at least one band row;
    - no data-looking line matched no record; manzana-only lines at the page top are valid only when
      the parser attached them to the last row of the previous page (record.spill); the same holds
      for an area row at the page top that was merged into the previous page's record. Header quote lines
      (from PDF page 38) and the invisible previous-page number under the last row are ignored.
    Pass the records of all pages scanned so far (or at least of this page and the previous one).
    """
    problems: list[str] = []
    lines = text.splitlines()
    page_areas = [a for a in areas if a.page == page]
    page_bands = [b for b in bands if b.page == page]
    spilled = {line for r in [*areas, *bands] for pg, line in r.spill if pg == page}

    start_lines = zone_start_lines(text)
    merged_rows = len(spilled & set(start_lines))  # first piece of the page was merged into the previous page's record
    expected = len(page_areas) + merged_rows
    if len(start_lines) != expected:
        problems.append(f"p{page}: {len(start_lines)} zone-start lines but {expected} area records")
    titles = len(AREA_TITLE.findall(text))
    if titles > expected:
        problems.append(f"p{page}: {titles} area titles but {expected} area records")

    title_lines = [i for i, ln in enumerate(lines, 1) if AREA_TITLE.search(ln) or BAND_TITLE.search(ln)]
    for i, ln in enumerate(lines, 1):
        if BAND_TITLE.search(ln):
            following = [t for t in title_lines if t > i]
            end = following[0] if following else len(lines) + 1
            if not any(i < b.line < end for b in page_bands):
                problems.append(f"p{page} line {i}: band title without any band row")

    record_lines = {r.line for r in [*page_areas, *page_bands]}
    last_nonblank = max((i for i, ln in enumerate(lines, 1) if ln.strip()), default=0)
    extends_record = False
    for i, ln in enumerate(lines, 1):
        if not ln.strip():
            continue
        if i in record_lines:
            extends_record = True
            continue
        if i in spilled:
            extends_record = True  # a merged area row or a page-top list: lines below extend it
            continue
        if HEADER_QUOTE.match(ln):
            continue
        if ln.strip() == str(page - 1) and _above_footer(lines, i):
            continue  # invisible previous-page number printed under the last row (pages 39, 48, 51, 714, 721)
        if is_continuation(ln) and i != last_nonblank:
            if not extends_record:
                problems.append(f"p{page} line {i}: continuation line with no record above: {ln.strip()}")
            continue
        extends_record = False
        looks_like_data = re.search(r"\d", ln) and not (
            NOISE.match(ln) or MUNICIPIO_MARKER.match(ln) or i == last_nonblank or "Tomo:" in ln
        )
        if looks_like_data:
            problems.append(f"p{page} line {i}: data-looking line matched no record: {ln.strip()}")
    return problems


def _by_municipio(records: Sequence[AreaRecord | BandRecord]) -> dict[str, list]:
    grouped: dict[str, list] = defaultdict(list)
    for r in records:
        grouped[r.municipio].append(r)
    return grouped


@dataclass(frozen=True)
class V4Result:
    """V4 outcome: errors block acceptance; warnings go to the log for human review."""

    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)


AREA_ATTRIBUTES = ("area_type", "frente", "fondo", "area", "val_m2")


def _places(records: Sequence[AreaRecord | BandRecord]) -> str:
    return ", ".join(f"{_where(r)} zona {r.zona}" for r in records)


def _check_cod_per_zone(group: Sequence[AreaRecord], municipio: str, errors: list[str]) -> None:
    """Rule (a): the same (municipio, zona, cod) in two area rows."""
    seen: dict[tuple[str, str], list] = defaultdict(list)
    for r in group:
        seen[(r.zona, r.cod)].append(r)
    for (zona, cod), same in seen.items():
        if len(same) > 1:
            errors.append(f"{municipio}: area COD {cod} repeated in zona {zona} ({_places(same)})")


def _check_area_cods_across_zones(group: Sequence[AreaRecord], municipio: str, result: V4Result) -> None:
    """Rules (b) and (e): a COD in several zonas must repeat identical attributes (a multi-zone area)."""
    by_cod: dict[str, list[AreaRecord]] = defaultdict(list)
    for a in group:
        by_cod[a.cod].append(a)
    for cod, same in by_cod.items():
        if len({a.zona for a in same}) < 2:
            continue
        differing = [f for f in AREA_ATTRIBUTES if len({getattr(a, f) for a in same}) > 1]
        if differing:
            result.errors.append(
                f"{municipio}: area COD {cod} has different {', '.join(differing)} across zonas ({_places(same)})"
            )
        else:
            zonas = ", ".join(sorted({a.zona for a in same}))
            result.warnings.append(
                f"{municipio}: multi-zone area COD {cod} in zonas {zonas} with identical attributes "
                f"({_places(same)}); criterio: pendiente de valuador certificado"
            )


def _check_manzana_owners(group: Sequence[AreaRecord], municipio: str, errors: list[str]) -> None:
    """Rule (c): a (zona, manzana) belongs to one area only; same-COD repeats are rule (a)."""
    owners: dict[tuple[str, str], list[AreaRecord]] = defaultdict(list)
    for a in group:
        for m in dict.fromkeys(a.manzanas):
            owners[(a.zona, m)].append(a)
    for (zona, manzana), same in owners.items():
        if len({a.cod for a in same}) > 1:
            places = ", ".join(f"COD {a.cod} ({_where(a)})" for a in same)
            errors.append(f"{municipio}: manzana {manzana} in zona {zona} appears in areas {places}")


BAND_REPEAT_CRITERIO = (
    "criterio: Manual rule 19 says one band belongs to one area; pendiente de valuador certificado"
)


def _check_band_manzanas(cod: str, same: Sequence[BandRecord], municipio: str, errors: list[str]) -> None:
    """A manzana in two rows of one (municipio, zona, band COD)."""
    owners: dict[tuple[str, str], list[BandRecord]] = defaultdict(list)
    for b in same:
        for m in dict.fromkeys(b.manzanas):
            owners[(b.zona, m)].append(b)
    for (zona, manzana), rows in owners.items():
        if len(rows) > 1:
            errors.append(
                f"{municipio}: manzana {manzana} in zona {zona} appears in several rows of band COD {cod} "
                f"({_places(rows)})"
            )


def _check_band_cods(group: Sequence[BandRecord], municipio: str, result: V4Result) -> None:
    """A band COD may repeat as printed; it is an error only if value or street differ, or a manzana is shared."""
    by_cod: dict[str, list[BandRecord]] = defaultdict(list)
    for b in group:
        by_cod[b.cod].append(b)
    for cod, same in by_cod.items():
        if len(same) < 2:
            continue
        differing = [f for f in ("val_m2", "vialidad") if len({getattr(b, f) for b in same}) > 1]
        for field_name in differing:
            result.errors.append(f"{municipio}: band COD {cod} has different {field_name} ({_places(same)})")
        _check_band_manzanas(cod, same, municipio, result.errors)
        if not differing:
            result.warnings.append(
                f"{municipio}: band COD {cod} repeated (same street, same value) in {_places(same)}; "
                f"{BAND_REPEAT_CRITERIO}"
            )


def check_v4(areas: Sequence[AreaRecord], bands: Sequence[BandRecord]) -> V4Result:
    """Coherence (rules a-f of the V4 protocol row); see protocolo_validacion.md.

    Area COD and band COD are separate series keyed by (kind, COD): sharing numbers is only a warning.
    """
    result = V4Result()
    area_groups, band_groups = _by_municipio(areas), _by_municipio(bands)
    for municipio, group in area_groups.items():
        _check_cod_per_zone(group, municipio, result.errors)
        _check_area_cods_across_zones(group, municipio, result)
        _check_manzana_owners(group, municipio, result.errors)
    for municipio, group in band_groups.items():
        _check_band_cods(group, municipio, result)
    for municipio, group in area_groups.items():
        shared = {a.cod for a in group} & {b.cod for b in band_groups.get(municipio, [])}
        if shared:
            result.warnings.append(
                f"{municipio}: area and band COD numbers overlap on {len(shared)} codes; separate series by kind"
            )
    result.warnings.extend(warn_value_outliers(areas, bands))
    return result


def warn_value_outliers(areas: Sequence[AreaRecord], bands: Sequence[BandRecord]) -> list[str]:
    """Warnings only: val_m2 more than 3 standard deviations from the mean of its municipality and kind."""
    warnings: list[str] = []
    for kind, records in (("area", areas), ("band", bands)):
        for municipio, group in _by_municipio(records).items():
            if len(group) < MIN_OUTLIER_SAMPLE:
                continue
            values = [float(r.val_m2) for r in group]
            mean, sd = statistics.fmean(values), statistics.pstdev(values)
            if sd == 0:
                continue
            for r, v in zip(group, values):
                if abs(v - mean) > 3 * sd:
                    warnings.append(
                        f"{municipio}: {kind} COD {r.cod} {_where(r)} val_m2 {r.val_m2} "
                        f"(mean {mean:.2f}, sd {sd:.2f})"
                    )
    return warnings


# --- Documented source exceptions -------------------------------------------------------------
# A value printed in the official PDF that violates a rule (e.g. val_m2 0.0) is never corrected.
# It is documented in source_exceptions.csv, quarantined (never loaded) and reported apart from errors.

EXCEPTION_COLUMNS = (
    "pdf_page", "municipio", "zona", "cod", "record_kind", "field",
    "published_value", "treatment", "verified_on", "evidence",
)
EXCEPTION_TREATMENTS = {"quarantine"}
EXCEPTION_FIELDS = {"val_m2"}
EXCEPTION_KINDS = {"area", "band"}
SOURCE_EXCEPTIONS_PATH = Path(__file__).resolve().parent / "source_exceptions.csv"


@dataclass(frozen=True)
class SourceException:
    pdf_page: int
    municipio: str
    zona: str
    cod: str
    record_kind: str
    field: str
    published_value: str
    treatment: str
    verified_on: str
    evidence: str

    @property
    def key(self) -> tuple[int, str, str, str, str]:
        return (self.pdf_page, self.municipio, self.zona, self.cod, self.record_kind)

    def describe(self) -> str:
        return f"p{self.pdf_page} {self.municipio} zona {self.zona} {self.record_kind} COD {self.cod}"


def _row_problems(row: dict[str, str]) -> list[str]:
    problems: list[str] = []
    if not re.fullmatch(r"\d+", row["pdf_page"]):
        problems.append("page must be a positive integer")
    if not row["municipio"].strip():
        problems.append("municipio is empty")
    if not re.fullmatch(r"\d{2}", row["zona"]):
        problems.append("zona must be 2 digits")
    if not re.fullmatch(r"\d{3}", row["cod"]):
        problems.append("cod must be 3 digits")
    if row["record_kind"] not in EXCEPTION_KINDS:
        problems.append(f"kind '{row['record_kind']}' not in {sorted(EXCEPTION_KINDS)}")
    if row["field"] not in EXCEPTION_FIELDS:
        problems.append(f"field '{row['field']}' not in {sorted(EXCEPTION_FIELDS)}")
    try:
        Decimal(row["published_value"])
    except InvalidOperation:
        problems.append(f"value '{row['published_value']}' is not a number")
    if row["treatment"] not in EXCEPTION_TREATMENTS:
        problems.append(f"treatment '{row['treatment']}' not in {sorted(EXCEPTION_TREATMENTS)}")
    try:
        date.fromisoformat(row["verified_on"])
    except ValueError:
        problems.append(f"date '{row['verified_on']}' is not ISO (YYYY-MM-DD)")
    if not row["evidence"].strip():
        problems.append("evidence is empty")
    return problems


def load_source_exceptions(path: Path = SOURCE_EXCEPTIONS_PATH) -> list[SourceException]:
    """Load and validate source_exceptions.csv; raises ValueError listing every problem."""
    with path.open(encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        if tuple(reader.fieldnames or ()) != EXCEPTION_COLUMNS:
            raise ValueError(f"{path.name}: header must be {','.join(EXCEPTION_COLUMNS)}")
        rows = list(reader)
    problems: list[str] = []
    loaded: list[SourceException] = []
    for n, row in enumerate(rows, 2):
        if None in row or any(v is None for v in row.values()):
            problems.append(f"line {n}: wrong number of columns")
            continue
        row_problems = _row_problems(row)
        problems.extend(f"line {n}: {p}" for p in row_problems)
        if not row_problems:
            loaded.append(SourceException(**{**row, "pdf_page": int(row["pdf_page"])}))
    seen: set[tuple] = set()
    for e in loaded:
        if e.key in seen:
            problems.append(f"{e.describe()}: duplicate exception key")
        seen.add(e.key)
    if problems:
        raise ValueError(f"{path.name}: " + "; ".join(problems))
    return loaded


@dataclass(frozen=True)
class V1Result:
    """V1 outcome: errors block acceptance; exceptions are documented source exceptions (reported, not errors)."""

    errors: list[str] = field(default_factory=list)
    exceptions: list[str] = field(default_factory=list)


def _record_key(r: AreaRecord | BandRecord) -> tuple[int, str, str, str, str]:
    return (r.page, r.municipio, r.zona, r.cod, _kind(r))


def _published(r: AreaRecord | BandRecord, exception: SourceException) -> bool:
    """True when the record's field holds exactly the documented published value."""
    return getattr(r, exception.field) == Decimal(exception.published_value)


def check_v1_with_exceptions(
    areas: Sequence[AreaRecord],
    bands: Sequence[BandRecord],
    exceptions: Sequence[SourceException],
    scanned_pages: set[int] | None = None,
) -> V1Result:
    """V1 where a record matching a documented exception (same key and published value) is not an error.

    The waiver covers only the documented field's positivity check; every other V1 problem of that
    record is still an error. A key match with a different value, or an exception matching no record
    on a scanned page (stale), is an error. Pages default to those of the given records.
    """
    records = [*areas, *bands]
    pages = {r.page for r in records} if scanned_pages is None else scanned_pages
    by_key = {e.key: e for e in exceptions}
    result = V1Result()
    used: set[tuple] = set()
    for r in records:
        value_problems, problems = _v1_record_problems(r)
        result.errors.extend(problems)
        exception = by_key.get(_record_key(r))
        if exception is None:
            result.errors.extend(value_problems)
            continue
        used.add(exception.key)
        if _published(r, exception):
            result.exceptions.append(
                f"{_where(r)} {_kind(r)} COD {r.cod}: documented source exception, "
                f"{exception.field} {getattr(r, exception.field)} ({exception.treatment}; "
                f"verified {exception.verified_on})"
            )
        else:
            result.errors.extend(value_problems)
            result.errors.append(
                f"{_where(r)} {_kind(r)} COD {r.cod}: {exception.field} {getattr(r, exception.field)} "
                f"differs from documented exception value {exception.published_value}"
            )
    for e in exceptions:
        if e.key not in used and e.pdf_page in pages:
            result.errors.append(f"{e.describe()}: documented exception matches no record on a scanned page")
    return result


def split_quarantined(
    records: Sequence[AreaRecord | BandRecord], exceptions: Sequence[SourceException]
) -> tuple[list[AreaRecord | BandRecord], list[AreaRecord | BandRecord]]:
    """(loadable, quarantined): quarantined records are returned untouched and must never be loaded."""
    by_key = {e.key: e for e in exceptions if e.treatment == "quarantine"}
    loadable: list[AreaRecord | BandRecord] = []
    quarantined: list[AreaRecord | BandRecord] = []
    for r in records:
        exception = by_key.get(_record_key(r))
        (quarantined if exception and _published(r, exception) else loadable).append(r)
    return loadable, quarantined
