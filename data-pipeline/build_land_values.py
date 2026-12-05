#!/usr/bin/env python3
"""Build the land-value CSV files of one municipality from Decree 386 (PDF) with checks V1-V4.

Usage (pilot defaults: Cuautitlan, PDF pages 3-8, output data/land_values/2027/cuautitlan/):
    python3 -I data-pipeline/build_land_values.py
    python3 -I data-pipeline/build_land_values.py --municipality COYOTEPEC --first 8 --last 10 --out /tmp/x

The text comes from `pdftotext -layout`; figures come only from the deterministic parser
(extract_land_values.py). Checks V1 (with documented source exceptions), V2, V3 and V4 run before
anything is written: if one reports an error nothing is written. Warnings go to the report.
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
from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))  # `python3 -I` does not add the script directory

from extract_land_values import (  # noqa: E402
    AreaRecord,
    BandRecord,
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
DEFAULT_PDFS = (
    Path("/mnt/c/0_ia_projects/project_1/sesiones/sesion_1/insumos/dic022.pdf"),
    Path.home() / "dev/datos/fuentes-catastro/decreto-386/dic022.pdf",
)
CATALOG_CSV = REPO / "data/catalogs/2027/municipalities.csv"
LAND_VALUES_DIR = REPO / "data/land_values/2027"
PILOT = {"municipality": "CUAUTITLAN", "first": 3, "last": 8}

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


def municipality_code(name: str, catalog_csv: Path = CATALOG_CSV) -> str:
    """Cadastral code (art. 28 of the Reglamento) of the municipality printed as `name` in the decree."""
    with catalog_csv.open(encoding="utf-8", newline="") as handle:
        codes = [row["cadastral_code"] for row in csv.DictReader(handle) if row["name_reglamento"] == name]
    if len(codes) != 1:
        raise BuildAborted([f"municipality {name!r} matches {len(codes)} rows of {catalog_csv.name} by regulation_name"])
    return codes[0]


def build(
    pages: Mapping[int, str],
    pdf_sha256: str,
    municipality: str,
    code: str,
    exceptions: list[SourceException],
    first: int,
    last: int,
) -> BuildResult:
    """Extract one municipality from page texts and run V1-V4; raises BuildAborted on any error."""
    extraction = extract_municipality(pages, municipality, pdf_sha256)
    areas, bands = extraction.areas, extraction.bands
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
        for number in sorted(pages)
        for problem in check_v3(pages[number], number, all_areas, all_bands)
    ]
    v4 = check_v4(loadable_areas, loadable_bands)

    checks = [
        Check("V1", v1_errors, [], v1.exceptions, {"areas": len(areas), "bands": len(bands),
              "source_exceptions": len(v1.exceptions), "errors": len(v1_errors)}),
        Check("V2", v2_errors, [], [], {"areas_checked": len(loadable_areas), "errors": len(v2_errors)}),
        Check("V3", v3_errors, [], [], {"pages_checked": len(pages), "errors": len(v3_errors)}),
        Check("V4", v4.errors, v4.warnings, [], {"errors": len(v4.errors), "warnings": len(v4.warnings)}),
    ]
    errors = [f"{c.code}: {e}" for c in checks for e in c.errors]
    if errors:
        raise BuildAborted(errors)
    return BuildResult(
        municipality, code, first, last, pdf_sha256, loadable_areas, loadable_bands,
        quarantined, len(extraction.rejected), checks,
    )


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


def report_md(result: BuildResult, pipeline_version: str, extracted_on: str) -> str:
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
        + "\n\n## V5: PENDIENTE\n\n"
        "Verificación cruzada (muestra estratificada contra la imagen de la página y contra NotebookLM) "
        "todavía no realizada; ningún dato de V5 se ha escrito.\n\n"
        "## Registros en cuarentena\n\n"
        + _listing([_quarantine_line(r) for r in result.quarantined])
        + "\n\n## Registros fuera de alcance\n\n"
        f"{result.rejected_count} registros de otros municipios en las mismas páginas (por ejemplo, la parte de la "
        "pág. 8 posterior al encabezado de Coyotepec) no se incluyen.\n"
    )


def readme_md(result: BuildResult, pipeline_version: str, extracted_on: str) -> str:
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
        f"| Páginas del PDF | {result.first}-{result.last} (la pág. {result.last} cambia de municipio a mitad de página; "
        "solo se toman las filas de este municipio) |\n"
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
        "(`street_key`): no se inventan.\n"
        "- `validation_report.md`: resultados de V1-V4 y advertencias exactas; V5 pendiente.\n"
        "- `validation_summary.json`: los mismos resultados en forma legible por máquina; el cargador "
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
        "V1-V4 aprobadas (ver `validation_report.md`). **V5 pendiente**: muestra estratificada contra la imagen de la "
        "página y contra NotebookLM.\n\n"
        "## Cómo se regeneró\n\n"
        "```\npython3 -I data-pipeline/build_land_values.py\n```\n"
        "Los CSV salen idénticos byte a byte en cada ejecución; solo cambian la fecha y la versión del pipeline "
        "de este archivo y del reporte.\n"
    )


def write_outputs(result: BuildResult, out: Path, pipeline_version: str, extracted_on: str) -> None:
    """Write the five output files; every text file is UTF-8 with LF line endings."""
    out.mkdir(parents=True, exist_ok=True)
    files = {
        AREA_FILE: _csv_text(AREA_HEADER, area_rows(result)),
        BAND_FILE: _csv_text(BAND_HEADER, band_rows(result)),
        "validation_summary.json": summary_json(result, pipeline_version),
        "validation_report.md": report_md(result, pipeline_version, extracted_on),
        "README.md": readme_md(result, pipeline_version, extracted_on),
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


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--pdf", type=Path, default=_default_pdf(), help="Decree 386 PDF (sha256 is verified)")
    parser.add_argument("--municipality", default=PILOT["municipality"], help="name as printed in the decree")
    parser.add_argument("--first", type=int, default=PILOT["first"], help="first PDF page (1-based)")
    parser.add_argument("--last", type=int, default=PILOT["last"], help="last PDF page (inclusive)")
    parser.add_argument("--out", type=Path, help="output directory (default data/land_values/2027/<municipality>)")
    parser.add_argument("--extracted-on", default=date.today().isoformat(), help="date written to README and report")
    parser.add_argument("--pipeline-version", default=None, help="default: git short hash of HEAD")
    args = parser.parse_args(argv)
    out = args.out or LAND_VALUES_DIR / re.sub(r"[^a-z0-9]+", "-", args.municipality.lower()).strip("-")
    try:
        if not args.pdf.is_file():
            raise BuildAborted([f"PDF not found: {args.pdf}"])
        digest = sha256_file(args.pdf)
        if digest != DECREE_SHA256:
            raise BuildAborted([f"PDF sha256 {digest} is not the Decree 386 file ({DECREE_SHA256})"])
        code = municipality_code(args.municipality)
        pages = read_pdf_pages(args.pdf, args.first, args.last)
        result = build(pages, digest, args.municipality, code, load_source_exceptions(), args.first, args.last)
        write_outputs(result, out, args.pipeline_version or git_short_hash(), args.extracted_on)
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


if __name__ == "__main__":
    sys.exit(main())
