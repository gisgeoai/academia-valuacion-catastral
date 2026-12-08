#!/usr/bin/env python3
"""Build the land-value CSV files of one or all municipalities from Decree 386 (PDF) with checks V1-V4.

Usage:
    python3 -I data-pipeline/build_land_values.py --municipality 001            # by cadastral code
    python3 -I data-pipeline/build_land_values.py --municipality "CUAUTITLAN"   # or by name (accents ignored)
    python3 -I data-pipeline/build_land_values.py --all                         # the 125 municipalities + index

Output: data/land_values/2027/<cadastral code>-<slug>/ per municipality (and README.md as an index with
--all). The page range of each municipality is detected from the decree; --first/--last override it for
one municipality.

The text comes from `pdftotext -layout`; figures come only from the deterministic parser
(extract_land_values.py). Checks V1 (with documented source exceptions), V2, V3 and V4 run before
anything is written: a municipality whose checks report an error is not written at all (--all reports
it, writes the others and exits with status 1). Warnings go to the report.
V5 (cross-verification against the page image) is a separate, manual step and is marked pending.

Outputs are sorted and UTF-8 with LF, so re-running gives byte-identical CSV files.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import re
import subprocess
import sys
import unicodedata
from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))  # `python3 -I` does not add the script directory

from extract_land_values import (  # noqa: E402
    AreaRecord,
    BandRecord,
    MunicipalityRange,
    detect_ranges,
    extract_municipality,
    parse_pages,
    read_pdf_pages,
    sha256_file,
)
from validate_land_values import (  # noqa: E402
    SourceException,
    check_v1_with_exceptions,
    check_v2,
    check_v3,
    check_v4,
    load_source_exceptions,
    split_quarantined,
)

REPO = Path(__file__).resolve().parent.parent
DECREE_SHA256 = "98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292"
DEFAULT_PDFS = (  # same file (sha256 is verified); the Linux copy reads 15x faster than /mnt/c
    Path.home() / "dev/datos/fuentes-catastro/decreto-386/dic022.pdf",
    Path("/mnt/c/0_ia_projects/project_1/sesiones/sesion_1/insumos/dic022.pdf"),
)
CATALOG_CSV = REPO / "data/catalogs/2027/municipalities.csv"
LAND_VALUES_DIR = REPO / "data/land_values/2027"

AREA_FILE = "homogeneous_areas.csv"
BAND_FILE = "value_bands.csv"
AREA_HEADER = [
    "municipality_code", "zone", "cod", "area_type", "blocks", "frontage_m", "depth_m",
    "lot_area_m2", "value_per_m2", "source_page", "source_line", "spill", "pdf_sha256",
]
BAND_HEADER = [
    "municipality_code", "zone", "street_name", "cod", "blocks", "value_per_m2",
    "source_page", "source_line", "spill", "pdf_sha256",
]
CRITERIO = "criterio: pendiente de valuador certificado"


class BuildAborted(Exception):
    """A check reported errors (or the input is unusable): nothing is written."""

    def __init__(self, errors: list[str]) -> None:
        super().__init__("\n".join(errors))
        self.errors = errors


@dataclass(frozen=True)
class Check:
    code: str
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    exceptions: list[str] = field(default_factory=list)
    details: dict = field(default_factory=dict)

    @property
    def passed(self) -> bool:
        return not self.errors


@dataclass(frozen=True)
class BuildResult:
    municipality: str
    municipality_code: str
    first: int
    last: int
    pdf_sha256: str
    areas: list[AreaRecord]
    bands: list[BandRecord]
    quarantined: list[AreaRecord | BandRecord]
    rejected_count: int
    checks: list[Check]
    shared_pages: tuple[int, ...] = ()  # pages of the range that also hold rows of a neighbouring municipality
    rejected_example: str = ""  # '<municipality>, pág. N' of the first row left out, for the report


FIRST_TABLE_PAGE = 3  # PDF pages 1-2 are the decree text; the tables start on page 3
LAST_SCAN_PAGE = 745  # PDF pages 746-747 are the signature page and the electronic-signature seal


@dataclass(frozen=True)
class CatalogMunicipality:
    code: str  # cadastral code, art. 28 of the Reglamento
    name: str  # name_reglamento, upper case
    name_inegi: str


@dataclass(frozen=True)
class PlannedMunicipality:
    code: str
    name: str  # catalog name_reglamento
    printed_name: str  # as printed in the decree
    first: int
    last: int

    @property
    def dir_name(self) -> str:
        return municipality_dir_name(self.code, self.name)


def normalize_name(name: str) -> str:
    """Upper case, no accents, single spaces: decree and Reglamento spell some names differently."""
    stripped = "".join(c for c in unicodedata.normalize("NFD", name) if unicodedata.category(c) != "Mn")
    return " ".join(stripped.upper().split())


def load_catalog(catalog_csv: Path = CATALOG_CSV) -> list[CatalogMunicipality]:
    with catalog_csv.open(encoding="utf-8", newline="") as handle:
        return [CatalogMunicipality(r["cadastral_code"], r["name_reglamento"], r["name_inegi"])
                for r in csv.DictReader(handle)]


def resolve_municipality(query: str, catalog: list[CatalogMunicipality]) -> CatalogMunicipality:
    """The catalog municipality named by a 3-digit cadastral code or by a name (accents and case ignored).

    A name is matched against name_reglamento and name_inegi; the Reglamento misprint
    'CUAUTITLAN ZCALLI' is not accepted (the catalog stores the corrected 'CUAUTITLAN IZCALLI').
    """
    wanted = normalize_name(query)
    matches = {
        m.code: m
        for m in catalog
        if wanted and (m.code == wanted or wanted in (normalize_name(m.name), normalize_name(m.name_inegi)))
    }
    if len(matches) != 1:
        raise BuildAborted([f"municipality {query!r} matches {len(matches)} catalog rows (code or name)"])
    return next(iter(matches.values()))


def municipality_code(name: str, catalog_csv: Path = CATALOG_CSV) -> str:
    """Cadastral code (art. 28 of the Reglamento) of the municipality printed as `name` in the decree."""
    return resolve_municipality(name, load_catalog(catalog_csv)).code


def municipality_dir_name(code: str, name: str) -> str:
    """Directory of one municipality under data/land_values/2027: '<cadastral code>-<slug>'."""
    return f"{code}-" + re.sub(r"[^a-z0-9]+", "-", normalize_name(name).lower()).strip("-")


def context_page(first: int) -> int | None:
    """Page read before a municipality's first page, as parsing context only.

    A manzana list at the top of a page continues the last row of the previous page (the previous
    municipality's, when the change happens in the middle of the page, as on PDF page 715): without the
    previous page those lines belong to no row.
    """
    return first - 1 if first > FIRST_TABLE_PAGE else None


def plan_municipalities(
    ranges: list[MunicipalityRange], catalog: list[CatalogMunicipality]
) -> tuple[list[PlannedMunicipality], list[CatalogMunicipality]]:
    """Map every detected range to its catalog municipality; also return the catalog municipalities not found.

    Aborts when a printed name matches no catalog municipality or two ranges match the same one.
    """
    by_name = {normalize_name(m.name): m for m in catalog}
    planned: list[PlannedMunicipality] = []
    problems: list[str] = []
    for r in ranges:
        found = by_name.get(normalize_name(r.name))
        if found is None:
            problems.append(f"decree name {r.name!r} (pages {r.first}-{r.last}) matches no catalog municipality")
        else:
            planned.append(PlannedMunicipality(found.code, found.name, r.name, r.first, r.last))
    codes = [p.code for p in planned]
    problems += [f"municipality {c} appears in more than one page range" for c in sorted(set(codes)) if codes.count(c) > 1]
    if problems:
        raise BuildAborted(problems)
    return planned, [m for m in catalog if m.code not in set(codes)]


def build(
    pages: Mapping[int, str],
    pdf_sha256: str,
    municipality: str,
    code: str,
    exceptions: list[SourceException],
    first: int,
    last: int,
) -> BuildResult:
    """Extract one municipality from page texts and run V1-V4; raises BuildAborted on any error.

    `pages` may also hold the page before `first` (see `context_page`): it is parsed so that top-of-page
    lines find their row, but it is not part of the range, so it is neither checked nor counted.
    """
    extraction = extract_municipality(pages, municipality, pdf_sha256)
    areas, bands = extraction.areas, extraction.bands
    rejected = [r for r in extraction.rejected if first <= r.page <= last]
    if not areas and not bands:
        raise BuildAborted([f"no records of {municipality} in PDF pages {first}-{last}"])
    own = [e for e in exceptions if e.municipio == municipality]

    wrong_code = sorted(
        {r.municipio_code for r in [*areas, *bands] if r.municipio_code not in (None, code)}, key=str
    )
    v1 = check_v1_with_exceptions(areas, bands, own, scanned_pages=set(range(first, last + 1)))
    v1_errors = [*v1.errors, *(f"page marker code {c} differs from catalog code {code}" for c in wrong_code)]

    records = [*areas, *bands]
    loadable, quarantined = split_quarantined(records, own)
    loadable_areas = [r for r in loadable if isinstance(r, AreaRecord)]
    loadable_bands = [r for r in loadable if isinstance(r, BandRecord)]

    v2_errors = check_v2(loadable_areas)
    every_record = parse_pages(pages, pdf_sha256)  # all municipalities: V3 counts every row of a page
    all_areas = [r for r in every_record if isinstance(r, AreaRecord)]
    all_bands = [r for r in every_record if isinstance(r, BandRecord)]
    v3_errors = [
        problem
        for number in sorted(n for n in pages if first <= n <= last)
        for problem in check_v3(pages[number], number, all_areas, all_bands)
    ]
    v4 = check_v4(loadable_areas, loadable_bands)

    checks = [
        Check("V1", v1_errors, [], v1.exceptions, {"areas": len(areas), "bands": len(bands),
              "source_exceptions": len(v1.exceptions), "errors": len(v1_errors)}),
        Check("V2", v2_errors, [], [], {"areas_checked": len(loadable_areas), "errors": len(v2_errors)}),
        Check("V3", v3_errors, [], [], {"pages_checked": len([n for n in pages if first <= n <= last]), "errors": len(v3_errors)}),
        Check("V4", v4.errors, v4.warnings, [], {"errors": len(v4.errors), "warnings": len(v4.warnings)}),
    ]
    errors = [f"{c.code}: {e}" for c in checks for e in c.errors]
    if errors:
        raise BuildAborted(errors)
    return BuildResult(
        municipality, code, first, last, pdf_sha256, loadable_areas, loadable_bands,
        quarantined, len(rejected), checks,
        tuple(sorted({r.page for r in rejected})),
        f"{rejected[0].municipio}, pág. {rejected[0].page}" if rejected else "",
    )


@dataclass(frozen=True)
class Failure:
    """A municipality whose checks reported errors: nothing of it is written."""

    municipality: PlannedMunicipality
    errors: list[str]


def build_municipalities(
    pages: Mapping[int, str],
    pdf_sha256: str,
    planned: list[PlannedMunicipality],
    exceptions: list[SourceException],
) -> tuple[list[BuildResult], list[Failure]]:
    """Build each planned municipality from its own pages (plus its context page); errors never stop the others."""
    results: list[BuildResult] = []
    failures: list[Failure] = []
    for item in planned:
        start = context_page(item.first) or item.first
        own_pages = {n: pages[n] for n in range(start, item.last + 1) if n in pages}
        try:
            results.append(
                build(own_pages, pdf_sha256, item.printed_name, item.code, exceptions, item.first, item.last)
            )
        except BuildAborted as aborted:
            failures.append(Failure(item, aborted.errors))
    return results, failures


def write_all(
    results: list[BuildResult], failures: list[Failure], root: Path, pipeline_version: str, extracted_on: str
) -> None:
    """Write every successful municipality to root/<code>-<slug>/ and the index README.md in root."""
    v5 = load_v5(root / V5_DIR_NAME)
    for result in results:
        write_outputs(
            result, root / municipality_dir_name(result.municipality_code, result.municipality),
            pipeline_version, extracted_on, (v5 or {}).get(result.municipality_code),
        )
    root.mkdir(parents=True, exist_ok=True)
    (root / "README.md").write_bytes(
        index_md(results, failures, pipeline_version, extracted_on, v5).encode("utf-8"))


# --- Rendering ---------------------------------------------------------------------------------


def _plain(value: Decimal) -> str:
    return format(value, "f")


def _spill(record: AreaRecord | BandRecord) -> str:
    return "|".join(f"{page}:{line}" for page, line in record.spill)


def _csv_text(header: list[str], rows: list[list[str]]) -> str:
    buffer = io.StringIO(newline="")
    writer = csv.writer(buffer, lineterminator="\n")
    writer.writerow(header)
    writer.writerows(rows)
    return buffer.getvalue()


def area_rows(result: BuildResult) -> list[list[str]]:
    ordered = sorted(result.areas, key=lambda r: (r.zona, r.cod, r.page, r.line))
    return [
        [result.municipality_code, r.zona, r.cod, r.area_type, "|".join(r.manzanas), _plain(r.frente),
         _plain(r.fondo), _plain(r.area), _plain(r.val_m2), str(r.page), str(r.line), _spill(r), r.pdf_sha256]
        for r in ordered
    ]


def band_rows(result: BuildResult) -> list[list[str]]:
    ordered = sorted(result.bands, key=lambda r: (r.zona, r.cod, r.page, r.line))
    return [
        [result.municipality_code, r.zona, r.vialidad, r.cod, "|".join(r.manzanas), _plain(r.val_m2),
         str(r.page), str(r.line), _spill(r), r.pdf_sha256]
        for r in ordered
    ]


def summary_json(result: BuildResult, pipeline_version: str) -> str:
    summary = {
        "areas": len(result.areas),
        "bands": len(result.bands),
        "checks": {c.code: {"passed": c.passed, "details": c.details} for c in result.checks},
        "municipality": result.municipality,
        "municipality_code": result.municipality_code,
        "pdf_pages": [result.first, result.last],
        "pdf_sha256": result.pdf_sha256,
        "pipeline_version": pipeline_version,
    }
    return json.dumps(summary, indent=2, sort_keys=True, ensure_ascii=False) + "\n"


def _listing(items: list[str]) -> str:
    return "\n".join(f"- {item}" for item in items) if items else "- Ninguna."


def _quarantine_line(record: AreaRecord | BandRecord) -> str:
    kind = "área" if isinstance(record, AreaRecord) else "banda"
    return f"pág. {record.page}, línea {record.line}: {kind} zona {record.zona} COD {record.cod}, val_m2 {_plain(record.val_m2)}"


V5_DIR_NAME = "v5"


def load_v5(directory: Path) -> dict[str, dict] | None:
    """The V5 summary written by v5_sample.py, by municipality code; None if it was never run."""
    path = directory / "summary.json"
    if not path.exists():
        return None
    rows = json.loads(path.read_text(encoding="utf-8"))
    return {row["municipality_code"]: row for row in rows}


def _v5_note(v5: dict) -> str:
    """One sentence stating what V5 found for this municipality, and what the check is worth."""
    return (
        f"{v5['sampled']} registros de la muestra, {v5['differences']} diferencias "
        f"(semilla {v5['seed']}). Lectura visual de los recortes de la página hecha por un "
        f"modelo de IA, no por una persona: es evidencia del cotejo, nunca un dato. "
        f"Detalle en `data/land_values/2027/{V5_DIR_NAME}/README.md`."
    )


def report_md(result: BuildResult, pipeline_version: str, extracted_on: str,
              v5: dict | None = None) -> str:
    sections = []
    for check in result.checks:
        status = "APROBADA" if check.passed else "FALLÓ"
        body = [f"## {check.code}: {status}", ""]
        body.append("Detalle: " + ", ".join(f"{k} = {v}" for k, v in check.details.items()) + ".")
        if check.exceptions:
            body += ["", "Excepciones de fuente documentadas (`source_exceptions.csv`):", _listing(check.exceptions)]
        if check.code == "V4":
            body += ["", f"Advertencias ({len(check.warnings)}), tal como las emite la validación:", _listing(check.warnings)]
        sections.append("\n".join(body))
    return (
        f"# Reporte de validación: {result.municipality} (págs. {result.first}-{result.last})\n\n"
        f"Decreto 386, sha256 del PDF `{result.pdf_sha256}`. Versión del pipeline: `{pipeline_version}`. "
        f"Fecha: {extracted_on}.\n\n"
        + "\n\n".join(sections)
        + (
            "\n\n## V5: PENDIENTE\n\n"
            "Verificación cruzada (muestra estratificada contra la imagen de la página y contra NotebookLM) "
            "todavía no realizada; ningún dato de V5 se ha escrito.\n\n"
            if v5 is None
            else f"\n\n## V5: {'APROBADA' if v5['passed'] else 'FALLÓ'}\n\n"
            f"Verificación cruzada contra la imagen de la página: {_v5_note(v5)}\n\n"
        )
        + "## Registros en cuarentena\n\n"
        + _listing([_quarantine_line(r) for r in result.quarantined])
        + "\n\n## Registros fuera de alcance\n\n"
        + (
            f"{result.rejected_count} registros de otros municipios en las mismas páginas (por ejemplo, de "
            f"{result.rejected_example}) no se incluyen.\n"
            if result.rejected_count
            else "0 registros de otros municipios en las mismas páginas.\n"
        )
    )


def _pages_cell(result: BuildResult) -> str:
    span = f"{result.first}-{result.last}" if result.first != result.last else str(result.first)
    shared = result.shared_pages
    if not shared:
        return span
    if len(shared) == 1:
        where = f"la pág. {shared[0]} cambia"
    else:
        where = "las págs. " + ", ".join(map(str, shared[:-1])) + f" y {shared[-1]} cambian"
    return f"{span} ({where} de municipio a mitad de página; solo se toman las filas de este municipio)"


def readme_md(result: BuildResult, pipeline_version: str, extracted_on: str,
              v5: dict | None = None) -> str:
    multi_zone = [w for w in next(c for c in result.checks if c.code == "V4").warnings if "multi-zone" in w]
    band_repeat = [w for w in next(c for c in result.checks if c.code == "V4").warnings if "repeated" in w]
    name = result.municipality
    return (
        f"# Valores de suelo 2027: {name} (código catastral {result.municipality_code})\n\n"
        "Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, "
        "Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. "
        "Sin datos institucionales ni personales.\n\n"
        "## Procedencia\n\n"
        "| Dato | Valor |\n| --- | --- |\n"
        f"| Páginas del PDF | {_pages_cell(result)} |\n"
        f"| sha256 del PDF | `{result.pdf_sha256}` |\n"
        f"| Versión del pipeline | `{pipeline_version}` |\n"
        f"| Fecha de extracción | {extracted_on} |\n"
        f"| Áreas homogéneas | {len(result.areas)} |\n"
        f"| Bandas de valor | {len(result.bands)} |\n"
        f"| Filas en cuarentena | {len(result.quarantined)} |\n\n"
        "## Archivos\n\n"
        f"- `{AREA_FILE}`: un renglón por área homogénea y zona, tal como se imprime. `blocks` son las manzanas separadas "
        "por `|` en el orden impreso; `spill` lista `página:línea` de los renglones de manzanas que la continúan en otra "
        "página (vacío si no hay).\n"
        f"- `{BAND_FILE}`: un renglón por banda de valor impresa. `street_name` es la vialidad como se publica, con los "
        "espacios colapsados. El decreto no publica el lado de la banda (`band_side`) ni la clave de calle "
        "(`street_key`): no se inventan."
        + (" Este municipio no tiene bandas de valor en el decreto: el archivo solo trae el encabezado." if not result.bands else "")
        + "\n"
        + (
            "- `validation_report.md`: resultados de V1-V4 y advertencias exactas; V5 pendiente.\n"
            if v5 is None
            else "- `validation_report.md`: resultados de V1-V5 y advertencias exactas.\n"
        )
        + "- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador "
        "(`data-pipeline/load_land_values.py`) lo usa para registrar V1-V4 en `catalog.validation_run`.\n\n"
        "## Notas de criterio\n\n"
        "- **Área en varias zonas.** El decreto imprime una misma área (mismo COD y mismos atributos) en más de una zona. "
        "Se conserva un renglón por (zona, COD) como se imprime; la base lo permite (migración 0008). "
        f"{CRITERIO}.\n"
        + _listing(multi_zone).replace("\n- ", "\n  - ").replace("- ", "  - ", 1)
        + "\n- **Banda con COD repetido.** El Manual Catastral (reglas 19 y 20) indica que una banda pertenece a una sola "
        "área y que los códigos son únicos en el municipio; el decreto no siempre lo sigue (migración 0009). "
        f"{CRITERIO}. "
        + ("Repeticiones en este municipio:\n" + _listing(band_repeat).replace("- ", "  - ") if band_repeat else "En este municipio no hay bandas con COD repetido.")
        + "\n\n## Validación\n\n"
        + (
            "V1-V4 aprobadas (ver `validation_report.md`). **V5 pendiente**: muestra estratificada contra la imagen de la "
            "página y contra NotebookLM.\n\n"
            if v5 is None
            else f"**V1-V5 aprobadas** (ver `validation_report.md`). V5: {_v5_note(v5)}\n\n"
            if v5["passed"]
            else f"V1-V4 aprobadas; **V5 FALLÓ** (ver `validation_report.md`). V5: {_v5_note(v5)}\n\n"
        )
        + "## Cómo se regeneró\n\n"
        f"```\npython3 -I data-pipeline/build_land_values.py --municipality {result.municipality_code}\n```\n"
        "Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline "
        "de este archivo y del reporte.\n"
    )


def _span(first: int, last: int) -> str:
    return f"{first}-{last}" if first != last else str(first)


def index_md(results: list[BuildResult], failures: list[Failure], pipeline_version: str, extracted_on: str,
             v5: dict[str, dict] | None = None) -> str:
    """Spanish index of the municipality directories: counts and V1-V5 status of each one."""
    rows: list[tuple[str, str]] = []
    for r in results:
        directory = municipality_dir_name(r.municipality_code, r.municipality)
        v4 = next(c for c in r.checks if c.code == "V4")
        own = (v5 or {}).get(r.municipality_code)
        v5_cell = "pendiente" if own is None else \
            f"{'OK' if own['passed'] else 'FALLÓ'} ({own['sampled']})"
        rows.append((r.municipality_code, (
            f"| {r.municipality_code} | {r.municipality} | {_span(r.first, r.last)} | {len(r.areas)} | {len(r.bands)} "
            f"| {len(r.quarantined)} | OK | OK | OK | OK ({len(v4.warnings)}) | {v5_cell} "
            f"| [{directory}]({directory}/) |"
        )))
    for f in failures:
        item = f.municipality
        failed = {e.split(":")[0] for e in f.errors}
        status = " | ".join("FALLÓ" if code in failed else "OK" for code in ("V1", "V2", "V3", "V4"))
        rows.append((item.code, (
            f"| {item.code} | {item.printed_name} | {_span(item.first, item.last)} | - | - | - | {status} | - "
            f"| no se escribió |"
        )))
    areas = sum(len(r.areas) for r in results)
    bands = sum(len(r.bands) for r in results)
    quarantined = sum(len(r.quarantined) for r in results)
    lines = [
        "# Valores de suelo 2027: índice por municipio",
        "",
        "Datos públicos extraídos del Decreto 386, *Tablas de valores unitarios de suelo y construcciones 2027*, "
        "Gaceta del Gobierno del Estado de México, 02-12-2026, Sección Segunda, Tomo CCXXII No. 101. "
        "Sin datos institucionales ni personales.",
        "",
        f"Versión del pipeline: `{pipeline_version}`. Fecha: {extracted_on}. Cada carpeta se llama "
        "`<código catastral>-<nombre>` (código del artículo 28 del Reglamento) y tiene los mismos cinco archivos "
        "que se describen en su `README.md`.",
        "",
        f"Total escrito: {len(results)} municipios, {areas} áreas homogéneas, {bands} bandas de valor, "
        f"filas en cuarentena (no se cargan): {quarantined}."
        + (" **V5 pendiente** en todos los municipios." if not v5 else
           f" V5: {sum(r['sampled'] for r in v5.values())} registros cotejados contra la imagen de la página, "
           f"{sum(r['differences'] for r in v5.values())} diferencias "
           f"(ver `{V5_DIR_NAME}/README.md`; lectura por un modelo de IA, no por una persona)."),
        "",
        "Las páginas se comparten con el municipio vecino cuando el cambio ocurre a mitad de página. "
        "V4 (advertencias) entre paréntesis: áreas en varias zonas, bandas con COD repetido y valores atípicos, "
        "todas con *criterio: pendiente de valuador certificado*. V5 entre paréntesis: registros de la muestra.",
        "",
        "| Código | Municipio | Págs. PDF | Áreas | Bandas | Cuarentena | V1 | V2 | V3 | V4 (advertencias) "
        "| V5 (muestra) | Carpeta |",
        "| --- | --- | --- | ---: | ---: | ---: | --- | --- | --- | --- | --- | --- |",
        *(row for _, row in sorted(rows)),
    ]
    if failures:
        lines += ["", "## Municipios no escritos", ""]
        for f in failures:
            lines.append(f"- {f.municipality.code} {f.municipality.printed_name}:")
            lines += [f"  - {error}" for error in f.errors]
    return "\n".join(lines) + "\n"


def write_outputs(result: BuildResult, out: Path, pipeline_version: str, extracted_on: str,
                  v5: dict | None = None) -> None:
    """Write the five output files; every text file is UTF-8 with LF line endings.

    `validation_summary.json` never carries V5: the loader rejects a summary that does, because
    only v5_sample.py may write a V5 row (see protocolo_validacion.md).
    """
    out.mkdir(parents=True, exist_ok=True)
    files = {
        AREA_FILE: _csv_text(AREA_HEADER, area_rows(result)),
        BAND_FILE: _csv_text(BAND_HEADER, band_rows(result)),
        "validation_summary.json": summary_json(result, pipeline_version),
        "validation_report.md": report_md(result, pipeline_version, extracted_on, v5),
        "README.md": readme_md(result, pipeline_version, extracted_on, v5),
    }
    for name, text in files.items():
        (out / name).write_bytes(text.encode("utf-8"))


# --- Command line ------------------------------------------------------------------------------


def git_short_hash() -> str:
    done = subprocess.run(
        ["git", "-C", str(REPO), "rev-parse", "--short", "HEAD"], capture_output=True, text=True, check=False
    )
    return done.stdout.strip() or "unknown"


def _default_pdf() -> Path:
    return next((p for p in DEFAULT_PDFS if p.exists()), DEFAULT_PDFS[0])


def _plan_one(pdf: Path, target: CatalogMunicipality, first: int | None, last: int | None,
              catalog: list[CatalogMunicipality]) -> tuple[PlannedMunicipality, dict[int, str]]:
    """Page range and texts of one municipality: detected from the whole decree, or given by --first/--last."""
    if first is not None and last is not None:
        start = context_page(first) or first
        pages = read_pdf_pages(pdf, start, last)
        printed = [r.name for r in detect_ranges(pages) if normalize_name(r.name) == normalize_name(target.name)]
        if len(printed) != 1:
            raise BuildAborted([f"{target.name} not found in PDF pages {first}-{last}"])
        return PlannedMunicipality(target.code, target.name, printed[0], first, last), pages
    pages = read_pdf_pages(pdf, FIRST_TABLE_PAGE, LAST_SCAN_PAGE)
    planned, _ = plan_municipalities(detect_ranges(pages), catalog)
    chosen = [p for p in planned if p.code == target.code]
    if not chosen:
        raise BuildAborted([f"{target.name} not found in PDF pages {FIRST_TABLE_PAGE}-{LAST_SCAN_PAGE}"])
    return chosen[0], pages


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--pdf", type=Path, default=_default_pdf(), help="Decree 386 PDF (sha256 is verified)")
    parser.add_argument("--municipality", help="cadastral code (e.g. 001) or name (accents and case ignored)")
    parser.add_argument("--all", action="store_true", help="build the 125 municipalities and the index README.md")
    parser.add_argument("--first", type=int, help="override: first PDF page (1-based) of --municipality")
    parser.add_argument("--last", type=int, help="override: last PDF page (inclusive) of --municipality")
    parser.add_argument("--out", type=Path, help="output directory (default data/land_values/2027/<code>-<slug>; "
                        "with --all, the parent of the municipality directories)")
    parser.add_argument("--extracted-on", default=date.today().isoformat(), help="date written to README and report")
    parser.add_argument("--pipeline-version", default=None, help="default: git short hash of HEAD")
    args = parser.parse_args(argv)
    if bool(args.municipality) == args.all:
        parser.error("give exactly one of --municipality or --all")
    if (args.first is None) != (args.last is None):
        parser.error("--first and --last go together")
    if args.first is not None and not args.municipality:
        parser.error("--first and --last need --municipality")
    version = args.pipeline_version or git_short_hash()
    try:
        catalog = load_catalog()
        target = None if args.all else resolve_municipality(args.municipality, catalog)  # fail on a bad name before reading the PDF
        if not args.pdf.is_file():
            raise BuildAborted([f"PDF not found: {args.pdf}"])
        digest = sha256_file(args.pdf)
        if digest != DECREE_SHA256:
            raise BuildAborted([f"PDF sha256 {digest} is not the Decree 386 file ({DECREE_SHA256})"])
        exceptions = load_source_exceptions()
        if args.all:
            return _main_all(args, digest, catalog, exceptions, version)
        item, pages = _plan_one(args.pdf, target, args.first, args.last, catalog)
        results, failures = build_municipalities(pages, digest, [item], exceptions)
        if failures:
            raise BuildAborted(failures[0].errors)
        result = results[0]
        out = args.out or LAND_VALUES_DIR / municipality_dir_name(result.municipality_code, result.municipality)
        # The summary is read next to the output directory, exactly as --all does, so that both
        # paths write the same files for the same municipality.
        v5 = load_v5(out.parent / V5_DIR_NAME) or {}
        write_outputs(result, out, version, args.extracted_on, v5.get(result.municipality_code))
    except BuildAborted as aborted:
        print("build aborted, no files written:\n" + "\n".join(aborted.errors), file=sys.stderr)
        return 1
    except (subprocess.CalledProcessError, ValueError) as error:
        print(f"build aborted, no files written: {error}", file=sys.stderr)
        return 1
    print(f"{result.municipality}: {len(result.areas)} areas, {len(result.bands)} bands -> {out}")
    for check in result.checks:
        print(f"{check.code} ok ({len(check.warnings)} warnings)")
    return 0


def _main_all(args: argparse.Namespace, digest: str, catalog: list[CatalogMunicipality],
              exceptions: list[SourceException], version: str) -> int:
    pages = read_pdf_pages(args.pdf, FIRST_TABLE_PAGE, LAST_SCAN_PAGE)
    planned, missing = plan_municipalities(detect_ranges(pages), catalog)
    if missing:
        raise BuildAborted([f"catalog municipality {m.code} {m.name} not found in the decree" for m in missing])
    results, failures = build_municipalities(pages, digest, planned, exceptions)
    root = args.out or LAND_VALUES_DIR
    write_all(results, failures, root, version, args.extracted_on)
    print(f"{len(results)} municipalities written to {root}: "
          f"{sum(len(r.areas) for r in results)} areas, {sum(len(r.bands) for r in results)} bands, "
          f"{sum(len(r.quarantined) for r in results)} quarantined")
    for f in failures:
        print(f"NOT WRITTEN {f.municipality.code} {f.municipality.printed_name}:", file=sys.stderr)
        print("\n".join(f"  {e}" for e in f.errors), file=sys.stderr)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
