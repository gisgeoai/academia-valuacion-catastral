#!/usr/bin/env python3
"""Pure validation checks V1-V4 for extracted land-value records (protocolo_validacion.md).

V1-V3 return a list of problem strings (empty = passed); V4 returns a V4Result with separate errors
(block) and warnings (logged). Nothing is fixed or dropped here: published PDF values are reported,
never corrected.
"""

from __future__ import annotations

import re
import statistics
from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass, field

from extract_land_values import MUNICIPIO_MARKER, AreaRecord, BandRecord, is_continuation

AREA_TITLE = re.compile(r"Á\s+R\s+E\s+A\s+H\s+O\s+M\s+O\s+G\s+É\s+N\s+E\s+A")
BAND_TITLE = re.compile(r"B\s+A\s+N\s+D\s+A\s+D\s+E\s+V\s+A\s+L\s+O\s+R")
AREA_TYPE = re.compile(r"^[A-Z][1-9]$")
NOISE = re.compile(r"^\s*(Miércoles|ZONA\s+MANZANAS|Gobierno del Estado|PERIÓDICO OFICIAL|GACETA|DEL GOBIERNO)")
MIN_OUTLIER_SAMPLE = 10


def _where(record: AreaRecord | BandRecord) -> str:
    return f"p{record.page} line {record.line}"


def check_v1(areas: Sequence[AreaRecord], bands: Sequence[BandRecord]) -> list[str]:
    """Structure: field formats and positive values."""
    problems: list[str] = []
    for r in [*areas, *bands]:
        kind = "area" if isinstance(r, AreaRecord) else "band"
        where = f"{_where(r)} {kind} COD {r.cod}"
        if not re.fullmatch(r"\d{3}", r.cod):
            problems.append(f"{where}: COD must be 3 digits")
        if not re.fullmatch(r"\d{2}", r.zona):
            problems.append(f"{where}: zona '{r.zona}' must be 2 digits")
        if r.val_m2 <= 0:
            problems.append(f"{where}: val_m2 {r.val_m2} must be > 0")
        if not r.manzanas or not all(re.fullmatch(r"\d{3}", m) for m in r.manzanas):
            problems.append(f"{where}: manzanas missing or not 3 digits: {r.manzanas}")
        if isinstance(r, AreaRecord):
            if not AREA_TYPE.fullmatch(r.area_type):
                problems.append(f"{where}: tipo '{r.area_type}' does not match [A-Z][1-9]")
        elif not r.vialidad.strip():
            problems.append(f"{where}: empty vialidad")
    return problems


def check_v2(areas: Sequence[AreaRecord]) -> list[str]:
    """Internal arithmetic: area == frente x fondo."""
    return [
        f"{_where(a)} area COD {a.cod}: {a.frente} x {a.fondo} = {a.frente * a.fondo}, printed {a.area}"
        for a in areas
        if a.area != a.frente * a.fondo
    ]


def check_v3(
    text: str, page: int, areas: Sequence[AreaRecord], bands: Sequence[BandRecord]
) -> list[str]:
    """Completeness of one page: title counts, band blocks with rows, silently dropped lines."""
    problems: list[str] = []
    lines = text.splitlines()
    page_areas = [a for a in areas if a.page == page]
    page_bands = [b for b in bands if b.page == page]

    titles = len(AREA_TITLE.findall(text))
    if titles != len(page_areas):
        problems.append(f"p{page}: {titles} area titles but {len(page_areas)} area records")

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


def _check_cod_per_zone(kind: str, group: Sequence, municipio: str, errors: list[str]) -> None:
    """Rule (a): the same (municipio, zona, cod) in two rows of the same kind."""
    seen: dict[tuple[str, str], list] = defaultdict(list)
    for r in group:
        seen[(r.zona, r.cod)].append(r)
    for (zona, cod), same in seen.items():
        if len(same) > 1:
            errors.append(f"{municipio}: {kind} COD {cod} repeated in zona {zona} ({_places(same)})")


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


def check_v4(areas: Sequence[AreaRecord], bands: Sequence[BandRecord]) -> V4Result:
    """Coherence (rules a-f of the V4 protocol row); see protocolo_validacion.md."""
    result = V4Result()
    area_groups, band_groups = _by_municipio(areas), _by_municipio(bands)
    for municipio, group in area_groups.items():
        _check_cod_per_zone("area", group, municipio, result.errors)
        _check_area_cods_across_zones(group, municipio, result)
        _check_manzana_owners(group, municipio, result.errors)
    for municipio, group in band_groups.items():
        _check_cod_per_zone("band", group, municipio, result.errors)
        by_cod: dict[str, list[BandRecord]] = defaultdict(list)
        for b in group:
            by_cod[b.cod].append(b)
        for cod, same in by_cod.items():
            if len({b.zona for b in same}) > 1:
                result.errors.append(f"{municipio}: band COD {cod} repeated across zonas ({_places(same)})")
        area_by_cod = {a.cod: a for a in area_groups.get(municipio, [])}
        for b in group:
            if b.cod in area_by_cod:
                a = area_by_cod[b.cod]
                result.errors.append(
                    f"{municipio}: COD {b.cod} used by area {_where(a)} and band {_where(b)}"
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
