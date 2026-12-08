#!/usr/bin/env python3
"""Validate the land-value CSV files of Decree 386 and load them into the database, per municipality.

Usage:
    python3 data-pipeline/load_land_values.py --municipality 001   # one municipality by cadastral code
    python3 data-pipeline/load_land_values.py --all                # the 125 directories of data/land_values/2027
    python3 data-pipeline/load_land_values.py --all --check-only   # validate only, no database

Validation (layer V1 of data-pipeline/protocolo_validacion.md) uses only the standard library and
runs for every selected directory before any connection is opened: if a single check fails anywhere,
the database is not touched. The load then runs data-pipeline/sql/load_land_values.sql through psql,
one transaction PER municipality (inside that municipality's directory, where the script reads the
CSV files by name): a failure rolls back only that municipality, is reported, the others still load
and the exit status is 1. It is idempotent and needs the MX-MEX 2027 edition created by
load_catalogs.py (it never creates one, never changes its status and never writes V5). The state of
that edition is moved only by promote_edition.py.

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

sys.path.insert(0, str(Path(__file__).resolve().parent))  # `python3 -I` does not add the script directory

from build_land_values import CatalogMunicipality, load_catalog, normalize_name  # noqa: E402
from validate_land_values import SourceException, load_source_exceptions  # noqa: E402

REPO = Path(__file__).resolve().parent.parent
DATA_ROOT = REPO / "data/land_values/2027"
CATALOG_CSV = REPO / "data/catalogs/2027/municipalities.csv"
LOAD_SQL = REPO / "data-pipeline/sql/load_land_values.sql"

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
DIR_NAME = re.compile(r"^([0-9]{3})-[a-z0-9-]+$")
BAND_MIN_COD = "300"  # value_band_cod_range_check


class LoadError(Exception):
    """A file failed validation; the message lists every problem found."""


def _read(path: Path, header: list[str], problems: list[str], allow_empty: bool = False) -> list[dict[str, str]]:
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
    if not out and not allow_empty:  # a municipality may have no value bands; the summary count says so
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


def _check_summary(path: Path, areas: int, bands: int, expected_code: str | None, problems: list[str]) -> str | None:
    """Check validation_summary.json against the CSV counts; returns its municipality_code (None if unreadable)."""
    if not path.is_file():
        problems.append(f"{path.name}: file not found")
        return None
    code: str | None = None
    try:
        summary = json.loads(path.read_text(encoding="utf-8"))
        checks = summary["checks"]
        if sorted(checks) != CHECKS:
            problems.append(f"{path.name}: checks are {sorted(checks)}, expected exactly {CHECKS} (V5 is not loaded)")
        for check in CHECKS:
            if not checks.get(check, {}).get("passed") is True:
                problems.append(f"{path.name}: check {check} did not pass")
        if summary["areas"] != areas or summary["bands"] != bands:
            problems.append(
                f"{path.name}: areas/bands {summary['areas']}/{summary['bands']} differ from CSV rows {areas}/{bands}"
            )
        if summary["pdf_sha256"] != DECREE_SHA256:
            problems.append(f"{path.name}: pdf_sha256 is not the Decree 386 hash")
        if not str(summary["pipeline_version"]).strip():
            problems.append(f"{path.name}: empty pipeline_version")
        code = summary["municipality_code"]
        if not isinstance(code, str) or not THREE_DIGITS.match(code):
            problems.append(f"{path.name}: municipality_code {code!r} is not 3 digits")
            code = None
        elif expected_code is not None and code != expected_code:
            problems.append(f"{path.name}: municipality_code {code} differs from the directory code {expected_code}")
    except (ValueError, KeyError, TypeError, AttributeError) as error:
        problems.append(f"{path.name}: unreadable summary ({error!r})")
    return code


def municipality_codes(catalog_csv: Path) -> set[str]:
    with catalog_csv.open(encoding="utf-8", newline="") as handle:
        return {row["cadastral_code"] for row in csv.DictReader(handle)}


def exception_code(exception: SourceException, catalog: list[CatalogMunicipality]) -> str | None:
    """Cadastral code of the municipality a documented source exception names (as printed in the decree)."""
    codes = [m.code for m in catalog if normalize_name(m.name) == normalize_name(exception.municipio)]
    return codes[0] if len(codes) == 1 else None


def _check_quarantined(
    name: str, kind: str, rows: list[dict[str, str]], code: str | None,
    exceptions: list[SourceException], catalog: list[CatalogMunicipality], problems: list[str],
) -> None:
    """A record documented as quarantined (source_exceptions.csv) must never be in a file that gets loaded."""
    for e in exceptions:
        if e.treatment != "quarantine" or e.record_kind != kind or exception_code(e, catalog) != code:
            continue
        for row in rows:
            if (row["zone"], row["cod"], row["source_page"]) == (e.zona, e.cod, str(e.pdf_page)) and \
                    _decimal(row["value_per_m2"]) == _decimal(e.published_value):
                problems.append(f"{name} line {row['_line']}: quarantined record ({e.describe()}) must not be loaded")


def validate_dir(
    data_dir: Path, catalog_csv: Path = CATALOG_CSV, exceptions: list[SourceException] | None = None
) -> list[str]:
    """V1 problems of one municipality directory; an empty list means it is valid. Stdlib only, no database.

    A directory named '<code>-<slug>' may only hold rows and a summary of that code; any other name still
    needs all its rows and its summary to carry one and the same code.
    """
    problems: list[str] = []
    catalog = load_catalog(catalog_csv)
    codes = {m.code for m in catalog}
    named = DIR_NAME.match(data_dir.name)
    expected = named.group(1) if named else None
    areas = _read(data_dir / AREA_FILE, AREA_HEADER, problems)
    bands = _read(data_dir / BAND_FILE, BAND_HEADER, problems, allow_empty=True)
    code = _check_summary(data_dir / SUMMARY_FILE, len(areas), len(bands), expected, problems)
    own = expected or code
    for name, rows, check in ((AREA_FILE, areas, _check_area), (BAND_FILE, bands, _check_band)):
        for row in rows:
            _check_common(name, row, codes, problems)
            check(row, problems)
            if own is not None and row["municipality_code"] != own:
                problems.append(f"{name} line {row['_line']}: municipality_code {row['municipality_code']!r} is not {own}")
    _check_unique(areas, ("municipality_code", "zone", "cod"), AREA_FILE, problems)
    _check_unique(bands, ("municipality_code", "zone", "cod", "source_page", "source_line"), BAND_FILE, problems)
    known = load_source_exceptions() if exceptions is None else exceptions
    _check_quarantined(AREA_FILE, "area", areas, own, known, catalog, problems)
    _check_quarantined(BAND_FILE, "band", bands, own, known, catalog, problems)
    return problems


def municipality_dirs(root: Path, selection: str | None) -> list[Path]:
    """Municipality directories under `root` in code order: all of them, or the one with cadastral code `selection`."""
    found = sorted(d for d in root.iterdir() if d.is_dir() and DIR_NAME.match(d.name)) if root.is_dir() else []
    if selection is None:
        if not found:
            raise LoadError(f"no municipality directories '<code>-<name>' in {root}")
        return found
    if not THREE_DIGITS.match(selection):
        raise LoadError(f"municipality {selection!r} is not a 3-digit cadastral code")
    chosen = [d for d in found if d.name.startswith(selection + "-")]
    if len(chosen) != 1:
        raise LoadError(f"municipality {selection}: {len(chosen)} directories in {root}")
    return chosen


def control_record(data_dir: Path) -> dict:
    """First row of each CSV of the directory: the loader re-reads it from the database after loading."""
    with (data_dir / AREA_FILE).open(encoding="utf-8", newline="") as handle:
        area = next(csv.DictReader(handle))
    with (data_dir / BAND_FILE).open(encoding="utf-8", newline="") as handle:
        band = next(csv.DictReader(handle), None)
    return {
        "municipality_code": area["municipality_code"],
        "area": {
            **{c: area[c] for c in ("zone", "cod", "area_type", "frontage_m", "depth_m", "lot_area_m2",
                                    "value_per_m2", "source_page", "source_line")},
            "blocks": len(area["blocks"].split("|")),
        },
        "band": None if band is None else {
            **{c: band[c] for c in ("zone", "cod", "street_name", "value_per_m2", "source_page", "source_line")},
            "blocks": len(band["blocks"].split("|")),
        },
    }


def load(data_dir: Path, role: str, summary: str, controls: str) -> str:
    """Run the SQL script for one municipality directory (one transaction); returns psql's output."""
    if not ROLE_RE.match(role):
        raise LoadError(f"invalid DB_ROLE: {role!r}")
    env = dict(os.environ)
    env.setdefault("PGPORT", "5433")
    env.setdefault("PGDATABASE", "academia")
    done = subprocess.run(
        ["psql", "-X", "-q", "-v", "ON_ERROR_STOP=1", "--set", f"role={role}", "--set", f"summary={summary}",
         "--set", f"controls={controls}", "-f", str(LOAD_SQL)],
        cwd=data_dir,  # \copy in the SQL script reads the CSV files by name from the current directory
        env=env,
        check=True,
        stdout=subprocess.PIPE,
        text=True,
    )
    return done.stdout or ""


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    what = parser.add_mutually_exclusive_group(required=True)
    what.add_argument("--municipality", metavar="CODE", help="load one municipality by cadastral code, e.g. 001")
    what.add_argument("--all", action="store_true", help="load every municipality directory under --data-root")
    what.add_argument("--data-dir", type=Path, help="load this one directory (any name; for testing)")
    parser.add_argument("--data-root", type=Path, default=DATA_ROOT, help="directory holding the municipality directories")
    parser.add_argument("--check-only", action="store_true", help="validate the files and stop")
    args = parser.parse_args(argv)
    try:
        dirs = [args.data_dir] if args.data_dir else municipality_dirs(args.data_root, None if args.all else args.municipality)
        try:
            exceptions = load_source_exceptions()
        except ValueError as error:
            raise LoadError(str(error)) from error
        problems = [f"{d.name}: {p}" for d in dirs for p in validate_dir(d, CATALOG_CSV, exceptions)]
        if problems:
            raise LoadError("\n".join(problems))
        count = len(dirs)
        print(f"V1 ok: {count} municipalit{'y' if count == 1 else 'ies'}", flush=True)
        if args.check_only:
            return 0
        role = os.environ.get("DB_ROLE", "academia_owner")
        if not ROLE_RE.match(role):
            raise LoadError(f"invalid DB_ROLE: {role!r}")
    except LoadError as error:
        print(f"validation failed, database not touched:\n{error}", file=sys.stderr)
        return 1
    loaded = 0
    for directory in dirs:
        summary = json.dumps(json.loads((directory / SUMMARY_FILE).read_text(encoding="utf-8")), sort_keys=True)
        try:
            output = load(directory, role, summary, json.dumps(control_record(directory), sort_keys=True))
        except subprocess.CalledProcessError as error:
            print(f"load failed for {directory.name} (transaction rolled back): psql exit {error.returncode}", file=sys.stderr)
            continue
        loaded += 1
        print(f"loaded {directory.name}", flush=True)
        if count == 1:
            print(output, end="")
    print(f"loaded {loaded} of {count}")
    return 0 if loaded == count else 1


if __name__ == "__main__":
    sys.exit(main())
