#!/usr/bin/env python3
"""Build Parquet files of the published land-value tables (Decree 386) from the validated CSV files.

Usage:
    .venv/bin/python -I data-pipeline/build_land_values_parquet.py

Input: data/land_values/2027/<municipality>/homogeneous_areas.csv and value_bands.csv, written by
build_land_values.py after checks V1-V5. Nothing else is read: no geometry and no institutional file.

Output (data/land_values/2027/parquet/):
    homogeneous_areas.parquet  one row per municipality + zone + area COD, with its block count
    blocks.parquet             one row per municipality + zone + block, with its area COD and band CODs
    value_bands.parquet        one row per printed value band, blocks as a list
    MANIFEST.json              source PDF hash and URL, output hashes, row counts and check V6

Check V6 (internal consistency) runs before anything is written; on an error nothing is written:
keys have the printed widths (municipality 3, zone 2, COD 3, block 3 digits), every row comes from the
same decree file, a block belongs to one area per zone, and every block of a band is in some area.

The block key is municipality (3) + zone (2) + block (3), the block level of the cadastral key
(Manual Catastral 2024, section II.4). Files are written single-threaded, sorted and without
timestamps, so the same input gives byte-identical files (checked by the tests). The pipeline version
written into each file is the sha256 of this script, so the files change only when the method changes.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import sys
import tempfile
from pathlib import Path

import duckdb

REPO = Path(__file__).resolve().parent.parent
DEFAULT_SOURCE = REPO / "data/land_values/2027"
DEFAULT_OUTPUT = DEFAULT_SOURCE / "parquet"
DECREE_SHA256 = "98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292"
DECREE_URL = "https://legislacion.edomex.gob.mx/sites/legislacion.edomex.gob.mx/files/files/pdf/gct/2026/dic022.pdf"
DECREE_TITLE = (
    "Decreto 386: Tablas de valores unitarios de suelo y construcciones 2027. Gaceta del Gobierno del "
    "Estado de México, 2-dic-2026, Sección Segunda, Tomo CCXXII No. 101"
)
EDITION_YEAR = 2027

AREAS_FILE = "homogeneous_areas.parquet"
BLOCKS_FILE = "blocks.parquet"
BANDS_FILE = "value_bands.parquet"
MANIFEST_FILE = "MANIFEST.json"
OUTPUT_FILES = (AREAS_FILE, BLOCKS_FILE, BANDS_FILE)


class V6Error(Exception):
    """Check V6 found an inconsistency; nothing was written."""

    def __init__(self, errors: list[str]) -> None:
        super().__init__("V6 failed:\n" + "\n".join(errors))
        self.errors = errors


def _connect() -> duckdb.DuckDBPyConnection:
    con = duckdb.connect()
    con.execute("SET threads = 1")  # one writer thread: deterministic row groups and bytes
    con.execute("SET preserve_insertion_order = true")
    return con


def _load(con: duckdb.DuckDBPyConnection, source: Path) -> None:
    areas = sorted(source.glob("*/homogeneous_areas.csv"))
    bands = sorted(source.glob("*/value_bands.csv"))
    if not areas:
        raise V6Error([f"no homogeneous_areas.csv under {source}"])
    con.execute(
        "CREATE TABLE raw_areas AS SELECT * FROM read_csv(?, header = true, all_varchar = true, "
        "union_by_name = true)", [[str(p) for p in areas]])
    con.execute(
        "CREATE TABLE raw_bands AS SELECT * FROM read_csv(?, header = true, all_varchar = true, "
        "union_by_name = true, columns = {'municipality_code': 'VARCHAR', 'zone': 'VARCHAR', "
        "'street_name': 'VARCHAR', 'cod': 'VARCHAR', 'blocks': 'VARCHAR', 'value_per_m2': 'VARCHAR', "
        "'source_page': 'VARCHAR', 'source_line': 'VARCHAR', 'spill': 'VARCHAR', 'pdf_sha256': 'VARCHAR'})",
        [[str(p) for p in bands]])
    con.execute("""
        CREATE TABLE areas AS
        SELECT municipality_code, zone, cod, area_type,
               CAST(frontage_m AS DECIMAL(12, 2)) AS frontage_m,
               CAST(depth_m AS DECIMAL(12, 2)) AS depth_m,
               CAST(lot_area_m2 AS DECIMAL(14, 2)) AS lot_area_m2,
               CAST(value_per_m2 AS DECIMAL(12, 2)) AS value_per_m2,
               string_split(blocks, '|') AS blocks,
               CAST(source_page AS INTEGER) AS source_page,
               CAST(source_line AS INTEGER) AS source_line,
               coalesce(spill, '') AS spill,
               pdf_sha256
        FROM raw_areas""")
    con.execute("""
        CREATE TABLE bands AS
        SELECT municipality_code, zone, street_name, cod,
               string_split(blocks, '|') AS blocks,
               CAST(value_per_m2 AS DECIMAL(12, 2)) AS value_per_m2,
               CAST(source_page AS INTEGER) AS source_page,
               CAST(source_line AS INTEGER) AS source_line,
               coalesce(spill, '') AS spill,
               pdf_sha256
        FROM raw_bands""")
    con.execute("""
        CREATE TABLE area_blocks AS
        SELECT municipality_code, zone, cod, unnest(blocks) AS block, source_page, source_line, pdf_sha256
        FROM areas""")
    con.execute("""
        CREATE TABLE band_blocks AS
        SELECT municipality_code, zone, cod, unnest(blocks) AS block FROM bands""")


def _check_v6(con: duckdb.DuckDBPyConnection, decree_sha256: str) -> list[str]:
    errors: list[str] = []
    widths = [
        ("areas", "municipality_code", 3), ("areas", "zone", 2), ("areas", "cod", 3),
        ("bands", "municipality_code", 3), ("bands", "zone", 2), ("bands", "cod", 3),
        ("area_blocks", "block", 3), ("band_blocks", "block", 3),
    ]
    for table, column, width in widths:
        bad = con.execute(
            f"SELECT DISTINCT {column} FROM {table} "
            f"WHERE {column} IS NULL OR NOT regexp_full_match({column}, '[0-9]{{{width}}}') ORDER BY 1 LIMIT 5"
        ).fetchall()
        for (value,) in bad:
            errors.append(f"{table}.{column} is not {width} digits: {value!r}")
    for table in ("areas", "bands"):
        for (value,) in con.execute(
                f"SELECT DISTINCT pdf_sha256 FROM {table} WHERE pdf_sha256 IS DISTINCT FROM ? ORDER BY 1",
                [decree_sha256]).fetchall():
            errors.append(f"{table} has rows from another file: pdf_sha256 {value!r}")
    for key, cods in con.execute("""
            SELECT municipality_code || zone || block, string_agg(DISTINCT cod, ',' ORDER BY cod)
            FROM area_blocks GROUP BY ALL HAVING count(DISTINCT cod) > 1 ORDER BY 1 LIMIT 20""").fetchall():
        errors.append(f"block {key} is in more than one area of its zone: {cods}")
    for key, in con.execute("""
            SELECT DISTINCT b.municipality_code || b.zone || b.block FROM band_blocks b
            ANTI JOIN area_blocks a USING (municipality_code, zone, block) ORDER BY 1 LIMIT 20""").fetchall():
        errors.append(f"band block {key} is not in any area")
    for key, in con.execute("""
            SELECT municipality_code || zone || cod FROM areas GROUP BY ALL HAVING count(*) > 1
            ORDER BY 1 LIMIT 20""").fetchall():
        errors.append(f"area {key} is printed twice in the same zone")
    return errors


def _kv(decree_sha256: str, pipeline_version: str, description: str) -> str:
    items = {
        "source": DECREE_TITLE,
        "source_url": DECREE_URL,
        "source_pdf_sha256": decree_sha256,
        "pipeline_version": pipeline_version,
        "license": "Public data: Decreto 386 as published in the Gaceta del Gobierno del Estado de Mexico",
        "description": description,
    }
    return "{" + ", ".join(f"{k}: '{v.replace(chr(39), chr(39) * 2)}'" for k, v in items.items()) + "}"


def _copy(con: duckdb.DuckDBPyConnection, query: str, path: Path, kv: str) -> None:
    con.execute(
        f"COPY ({query}) TO '{path}' (FORMAT parquet, COMPRESSION zstd, ROW_GROUP_SIZE 1000000, "
        f"KV_METADATA {kv})")


def _sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def script_version() -> str:
    """The first 16 hex digits of this script's sha256: the method version written into each file."""
    return "sha256:" + _sha256(Path(__file__).resolve())[:16]


def build(source: Path = DEFAULT_SOURCE, output: Path = DEFAULT_OUTPUT, *,
          decree_sha256: str = DECREE_SHA256, pipeline_version: str | None = None) -> dict:
    """Build the three Parquet files and MANIFEST.json; return the manifest. Raise V6Error on errors."""
    pipeline_version = pipeline_version or script_version()
    con = _connect()
    _load(con, source)
    errors = _check_v6(con, decree_sha256)
    if errors:
        raise V6Error(errors)

    queries = {
        AREAS_FILE: ("""
            SELECT municipality_code, zone, cod, area_type, frontage_m, depth_m, lot_area_m2, value_per_m2,
                   CAST(len(blocks) AS INTEGER) AS block_count, CAST(? AS INTEGER) AS edition_year,
                   source_page, source_line, spill, pdf_sha256
            FROM areas ORDER BY municipality_code, zone, cod""".replace("?", str(EDITION_YEAR)),
                     "One row per homogeneous area as printed (municipality + zone + COD)."),
        BLOCKS_FILE: ("""
            SELECT a.municipality_code || a.zone || a.block AS block_key,
                   a.municipality_code, a.zone, a.block, a.cod AS area_cod,
                   coalesce(list_sort(list_distinct(list(b.cod) FILTER (WHERE b.cod IS NOT NULL))),
                            []::VARCHAR[]) AS band_cods,
                   a.source_page, a.source_line, a.pdf_sha256
            FROM area_blocks a
            LEFT JOIN band_blocks b USING (municipality_code, zone, block)
            GROUP BY ALL ORDER BY block_key""",
                      "One row per block: block key (municipality 3 + zone 2 + block 3), area COD and band CODs."),
        BANDS_FILE: ("""
            SELECT municipality_code, zone, street_name, cod, blocks, value_per_m2,
                   source_page, source_line, spill, pdf_sha256
            FROM bands ORDER BY municipality_code, zone, cod, street_name, source_page, source_line""",
                     "One row per printed value band; blocks as a list."),
    }

    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        staging = Path(tmp)
        files: dict[str, dict] = {}
        counts: dict[str, int] = {}
        for name, (query, description) in queries.items():
            path = staging / name
            _copy(con, query, path, _kv(decree_sha256, pipeline_version, description))
            rows = con.execute(f"SELECT count(*) FROM read_parquet('{path}')").fetchone()[0]
            files[name] = {"sha256": _sha256(path), "bytes": path.stat().st_size, "rows": rows}
            counts[name.removesuffix(".parquet")] = rows
        manifest = {
            "schema_version": 1,
            "edition_year": EDITION_YEAR,
            "source": {"title": DECREE_TITLE, "url": DECREE_URL, "pdf_sha256": decree_sha256},
            "built_from": "data/land_values/2027/*/homogeneous_areas.csv and value_bands.csv (checks V1-V5)",
            "pipeline_version": pipeline_version,
            "duckdb_version": duckdb.__version__,
            "counts": counts,
            "files": files,
            "v6": {
                "checks": [
                    "keys have the printed widths (municipality 3, zone 2, COD 3, block 3 digits)",
                    "every row comes from the decree file in source.pdf_sha256",
                    "a block belongs to one area per zone",
                    "every block of a value band is in some area",
                    "an area is printed once per zone",
                ],
                "errors": [],
            },
        }
        (staging / MANIFEST_FILE).write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        output.mkdir(parents=True, exist_ok=True)
        for name in (*OUTPUT_FILES, MANIFEST_FILE):
            shutil.move(str(staging / name), str(output / name))
    return manifest


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args(argv)
    try:
        manifest = build(args.source, args.output)
    except V6Error as error:
        print(error, file=sys.stderr)
        return 1
    print(json.dumps(manifest["counts"], indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
