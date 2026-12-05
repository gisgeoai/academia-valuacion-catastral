#!/usr/bin/env python3
"""Validate the Cuautitlan land-value CSV files and load them into the database (pilot).

Usage:
    python3 data-pipeline/load_land_values.py              # validate, then load
    python3 data-pipeline/load_land_values.py --check-only # validate only, no database

Validation (layer V1 of data-pipeline/protocolo_validacion.md) uses only the standard library and
runs before any connection is opened: if a single check fails, the database is not touched.
The load runs data-pipeline/sql/load_land_values.sql through psql in one transaction, is idempotent
and needs the MX-MEX 2027 draft edition created by load_catalogs.py (it never creates one).

Connection: standard libpq variables, same defaults as load_catalogs.py (Unix socket, port 5433,
database "academia", then SET ROLE to DB_ROLE). No credentials in this file.
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import re
import subprocess
import sys
from decimal import Decimal, InvalidOperation
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
DATA_DIR = Path("data/land_values/2027/cuautitlan")  # relative to REPO; the SQL script uses the same paths
CATALOG_CSV = REPO / "data/catalogs/2027/municipalities.csv"
LOAD_SQL = Path("data-pipeline/sql/load_land_values.sql")

DECREE_SHA256 = "98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292"
AREA_FILE = "homogeneous_areas.csv"
BAND_FILE = "value_bands.csv"
SUMMARY_FILE = "validation_summary.json"
AREA_HEADER = [
    "municipality_code", "zone", "cod", "area_type", "blocks", "frontage_m", "depth_m",
    "lot_area_m2", "value_per_m2", "source_page", "source_line", "spill", "pdf_sha256",
]
BAND_HEADER = [
    "municipality_code", "zone", "street_name", "cod", "blocks", "value_per_m2",
    "source_page", "source_line", "spill", "pdf_sha256",
]
CHECKS = ["V1", "V2", "V3", "V4"]  # V5 is never written by this loader

THREE_DIGITS = re.compile(r"^[0-9]{3}$")
TWO_DIGITS = re.compile(r"^[0-9]{2}$")
AREA_TYPE = re.compile(r"^[A-Z][0-9]?$")  # same rule as homogeneous_area_area_type_check
NUMBER = re.compile(r"^[0-9]+(\.[0-9]{1,2})?$")  # plain decimal, at most 2 decimals (numeric(_,2))
POSITIVE_INT = re.compile(r"^[1-9][0-9]*$")
SPILL = re.compile(r"^[1-9][0-9]*:[1-9][0-9]*(\|[1-9][0-9]*:[1-9][0-9]*)*$")
SHA256 = re.compile(r"^[0-9a-f]{64}$")
ROLE_RE = re.compile(r"^[a-z_][a-z0-9_]*$")
BAND_MIN_COD = "300"  # value_band_cod_range_check


class LoadError(Exception):
    """A file failed validation; the message lists every problem found."""


def _read(path: Path, header: list[str], problems: list[str]) -> list[dict[str, str]]:
    if not path.is_file():
        problems.append(f"{path.name}: file not found")
        return []
    with path.open(encoding="utf-8", newline="") as handle:
        rows = list(csv.reader(handle))
    if not rows or rows[0] != header:
        problems.append(f"{path.name}: header is {rows[0] if rows else []}, expected {header}")
        return []
    out: list[dict[str, str]] = []
    for line, values in enumerate(rows[1:], start=2):
        if len(values) != len(header):
            problems.append(f"{path.name} line {line}: {len(values)} columns, expected {len(header)}")
        else:
            out.append({**dict(zip(header, values)), "_line": str(line)})
    if not out:
        problems.append(f"{path.name}: no data rows")
    return out


def _decimal(value: str) -> Decimal | None:
    try:
        return Decimal(value)
    except InvalidOperation:
        return None


def _check_common(name: str, row: dict[str, str], codes: set[str], problems: list[str]) -> None:
    where = f"{name} line {row['_line']}"
    if row["municipality_code"] not in codes:
        problems.append(f"{where}: municipality_code {row['municipality_code']!r} not in municipalities.csv")
    if not TWO_DIGITS.match(row["zone"]):
        problems.append(f"{where}: zone {row['zone']!r} is not 2 digits")
    if not THREE_DIGITS.match(row["cod"]):
        problems.append(f"{where}: cod {row['cod']!r} is not 3 digits")
    blocks = row["blocks"].split("|") if row["blocks"] else []
    if not blocks or not all(THREE_DIGITS.match(b) for b in blocks):
        problems.append(f"{where}: blocks {row['blocks']!r} empty or not 3-digit codes separated by |")
    elif len(set(blocks)) != len(blocks):
        problems.append(f"{where}: blocks repeat a code within the row")
    for column in ("source_page", "source_line"):
        if not POSITIVE_INT.match(row[column]):
            problems.append(f"{where}: {column} {row[column]!r} is not a positive integer")
    if row["spill"] and not SPILL.match(row["spill"]):
        problems.append(f"{where}: spill {row['spill']!r} is not page:line pairs separated by |")
    if row["pdf_sha256"] != DECREE_SHA256:
        problems.append(f"{where}: pdf_sha256 {row['pdf_sha256']!r} is not the Decree 386 hash")
    value = row["value_per_m2"]
    if not NUMBER.match(value) or _decimal(value) <= 0:
        problems.append(f"{where}: value_per_m2 {value!r} is not a positive plain decimal (2 decimals max)")


def _check_area(row: dict[str, str], problems: list[str]) -> None:
    where = f"{AREA_FILE} line {row['_line']}"
    if not AREA_TYPE.match(row["area_type"]):
        problems.append(f"{where}: area_type {row['area_type']!r} does not match [A-Z][0-9]?")
    numbers: dict[str, Decimal] = {}
    for column in ("frontage_m", "depth_m", "lot_area_m2"):
        value = row[column]
        if not NUMBER.match(value) or _decimal(value) <= 0:
            problems.append(f"{where}: {column} {value!r} is not a positive plain decimal (2 decimals max)")
        else:
            numbers[column] = Decimal(value)
    if len(numbers) == 3 and numbers["lot_area_m2"] != numbers["frontage_m"] * numbers["depth_m"]:  # V2
        problems.append(
            f"{where}: lot_area_m2 {row['lot_area_m2']} != frontage_m {row['frontage_m']} x depth_m {row['depth_m']}"
        )


def _check_band(row: dict[str, str], problems: list[str]) -> None:
    where = f"{BAND_FILE} line {row['_line']}"
    if not row["street_name"].strip() or row["street_name"] != " ".join(row["street_name"].split()):
        problems.append(f"{where}: street_name {row['street_name']!r} is empty or has extra spaces")
    if THREE_DIGITS.match(row["cod"]) and row["cod"] < BAND_MIN_COD:
        problems.append(f"{where}: cod {row['cod']} is below {BAND_MIN_COD}, the minimum for value bands")


def _check_unique(rows: list[dict[str, str]], key: tuple[str, ...], name: str, problems: list[str]) -> None:
    seen: set[tuple[str, ...]] = set()
    for row in rows:
        value = tuple(row[c] for c in key)
        if value in seen:
            problems.append(f"{name} line {row['_line']}: duplicate key {dict(zip(key, value))}")
        seen.add(value)


def _check_summary(path: Path, areas: int, bands: int, problems: list[str]) -> None:
    if not path.is_file():
        problems.append(f"{path.name}: file not found")
        return
    try:
        summary = json.loads(path.read_text(encoding="utf-8"))
        checks = summary["checks"]
        if sorted(checks) != CHECKS:
            problems.append(f"{path.name}: checks are {sorted(checks)}, expected exactly {CHECKS} (V5 is not loaded)")
        for code in CHECKS:
            if not checks.get(code, {}).get("passed") is True:
                problems.append(f"{path.name}: check {code} did not pass")
        if summary["areas"] != areas or summary["bands"] != bands:
            problems.append(
                f"{path.name}: areas/bands {summary['areas']}/{summary['bands']} differ from CSV rows {areas}/{bands}"
            )
        if summary["pdf_sha256"] != DECREE_SHA256:
            problems.append(f"{path.name}: pdf_sha256 is not the Decree 386 hash")
        if not str(summary["pipeline_version"]).strip():
            problems.append(f"{path.name}: empty pipeline_version")
    except (ValueError, KeyError, TypeError, AttributeError) as error:
        problems.append(f"{path.name}: unreadable summary ({error!r})")


def municipality_codes(catalog_csv: Path) -> set[str]:
    with catalog_csv.open(encoding="utf-8", newline="") as handle:
        return {row["cadastral_code"] for row in csv.DictReader(handle)}


def validate_dir(data_dir: Path, catalog_csv: Path = CATALOG_CSV) -> list[str]:
    """V1 problems of the land-value files; an empty list means they are valid. Stdlib only, no database."""
    problems: list[str] = []
    codes = municipality_codes(catalog_csv)
    areas = _read(data_dir / AREA_FILE, AREA_HEADER, problems)
    bands = _read(data_dir / BAND_FILE, BAND_HEADER, problems)
    for row in areas:
        _check_common(AREA_FILE, row, codes, problems)
        _check_area(row, problems)
    for row in bands:
        _check_common(BAND_FILE, row, codes, problems)
        _check_band(row, problems)
    _check_unique(areas, ("municipality_code", "zone", "cod"), AREA_FILE, problems)
    _check_unique(bands, ("municipality_code", "zone", "cod", "source_page", "source_line"), BAND_FILE, problems)
    _check_summary(data_dir / SUMMARY_FILE, len(areas), len(bands), problems)
    return problems


def load(role: str, summary: str) -> None:
    if not ROLE_RE.match(role):
        raise LoadError(f"invalid DB_ROLE: {role!r}")
    env = dict(os.environ)
    env.setdefault("PGPORT", "5433")
    env.setdefault("PGDATABASE", "academia")
    subprocess.run(
        ["psql", "-X", "-q", "-v", "ON_ERROR_STOP=1", "--set", f"role={role}", "--set", f"summary={summary}",
         "-f", str(LOAD_SQL)],
        cwd=REPO,  # \copy in the SQL script reads paths relative to the repository root
        env=env,
        check=True,
    )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check-only", action="store_true", help="validate the files and stop")
    parser.add_argument("--data-dir", type=Path, default=REPO / DATA_DIR, help="directory to validate (testing)")
    args = parser.parse_args(argv)
    try:
        if not args.check_only and args.data_dir.resolve() != (REPO / DATA_DIR).resolve():
            raise LoadError("only the pilot directory can be loaded; use --check-only for another directory")
        problems = validate_dir(args.data_dir)
        if problems:
            raise LoadError("\n".join(problems))
        summary = (args.data_dir / SUMMARY_FILE).read_text(encoding="utf-8")
        print(f"V1 ok: {args.data_dir}", flush=True)
        if not args.check_only:
            load(os.environ.get("DB_ROLE", "academia_owner"), json.dumps(json.loads(summary), sort_keys=True))
            print("loaded")
    except LoadError as error:
        print(f"validation failed, database not touched:\n{error}", file=sys.stderr)
        return 1
    except subprocess.CalledProcessError as error:
        print(f"load failed (transaction rolled back): psql exit {error.returncode}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
