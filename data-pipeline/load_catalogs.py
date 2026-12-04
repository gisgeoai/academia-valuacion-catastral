#!/usr/bin/env python3
"""Validate the 2027 catalogs and load them into the database.

Usage:
    python3 data-pipeline/load_catalogs.py              # validate, then load
    python3 data-pipeline/load_catalogs.py --check-only # validate only, no database

Validation (layer V1 of data-pipeline/protocolo_validacion.md) uses only the standard library and
runs before any connection is opened: if a single check fails, the database is not touched.
The load runs data-pipeline/sql/load_catalogs.sql through psql in one transaction and is
idempotent (running it twice leaves the same rows).

Connection: standard libpq variables, same defaults as db/migrate.sh (Unix socket, port 5433,
database "academia", then SET ROLE to DB_ROLE). No credentials in this file.
"""

from __future__ import annotations

import argparse
import csv
import os
import re
import subprocess
import sys
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
CATALOG_DIR = Path("data/catalogs/2027")  # relative to REPO; the SQL script uses the same paths
LOAD_SQL = Path("data-pipeline/sql/load_catalogs.sql")

CONSTRUCTION_FILE = "construction_unit_values.csv"
CONSTRUCTION_HEADER = ["code", "category", "unit", "value_2027", "source_page"]
CONSTRUCTION_ROWS = 119  # Decree 386, PDF pp. 722-745
CONSTRUCTION_PAGES = range(722, 746)
UNITS = {"M2", "ML", "M3", "KG", "TON"}

MUNICIPALITY_FILE = "municipalities.csv"
MUNICIPALITY_HEADER = ["cadastral_code", "name_reglamento", "inegi_state_code", "inegi_code", "name_inegi"]
MUNICIPALITY_ROWS = 125  # art. 28 of the Reglamento; 125 municipalities of the Estado de Mexico
INEGI_STATE = "15"

CODE_RE = re.compile(r"^[HCIQE][A-Z][1-4]$")  # same rule as construction_unit_value_code_check
THREE_DIGITS_RE = re.compile(r"^[0-9]{3}$")
MONEY_RE = re.compile(r"^[0-9]+\.[0-9]{2}$")  # published with two decimals, no thousands separator
ROLE_RE = re.compile(r"^[a-z_][a-z0-9_]*$")


class CatalogError(Exception):
    """A catalog file failed validation; the message lists every problem found."""


@dataclass(frozen=True)
class Table:
    header: list[str]
    rows: list[dict[str, str]]


def read_csv(path: Path) -> Table:
    with path.open(encoding="utf-8", newline="") as handle:
        reader = csv.reader(handle)
        header = next(reader, [])
        rows = [dict(zip(header, values)) for values in reader if values]
    return Table(header, rows)


def _check_header(table: Table, expected: list[str], errors: list[str]) -> bool:
    if table.header != expected:
        errors.append(f"header is {table.header}, expected {expected}")
        return False
    return True


def _check_count(table: Table, expected: int, errors: list[str]) -> None:
    if len(table.rows) != expected:
        errors.append(f"{len(table.rows)} rows, expected {expected}")


def _check_unique(table: Table, column: str, errors: list[str]) -> None:
    seen: set[str] = set()
    for line, row in enumerate(table.rows, start=2):
        value = row[column]
        if value in seen:
            errors.append(f"line {line}: duplicate {column} {value!r}")
        seen.add(value)


def validate_construction(table: Table) -> list[str]:
    """Problems in the construction unit values table; an empty list means it is valid."""
    errors: list[str] = []
    if not _check_header(table, CONSTRUCTION_HEADER, errors):
        return errors
    _check_count(table, CONSTRUCTION_ROWS, errors)
    _check_unique(table, "code", errors)
    for line, row in enumerate(table.rows, start=2):
        if not CODE_RE.match(row["code"]):
            errors.append(f"line {line}: code {row['code']!r} is not use + class + category 1-4")
        if not row["category"].strip():
            errors.append(f"line {line}: empty category")
        if row["unit"] not in UNITS:
            errors.append(f"line {line}: unit {row['unit']!r} not in {sorted(UNITS)}")
        if not MONEY_RE.match(row["value_2027"]):
            errors.append(f"line {line}: value {row['value_2027']!r} is not an amount with two decimals")
        else:
            try:
                if Decimal(row["value_2027"]) <= 0:
                    errors.append(f"line {line}: value must be greater than 0")
            except InvalidOperation:
                errors.append(f"line {line}: value {row['value_2027']!r} is not a number")
        if not row["source_page"].isdigit() or int(row["source_page"]) not in CONSTRUCTION_PAGES:
            errors.append(f"line {line}: source_page {row['source_page']!r} outside PDF pp. 722-745")
    return errors


def validate_municipalities(table: Table) -> list[str]:
    """Problems in the municipality codes table; an empty list means it is valid."""
    errors: list[str] = []
    if not _check_header(table, MUNICIPALITY_HEADER, errors):
        return errors
    _check_count(table, MUNICIPALITY_ROWS, errors)
    for column in ("cadastral_code", "inegi_code", "name_inegi", "name_reglamento"):
        _check_unique(table, column, errors)
    for line, row in enumerate(table.rows, start=2):
        for column in ("cadastral_code", "inegi_code"):
            if not THREE_DIGITS_RE.match(row[column]):
                errors.append(f"line {line}: {column} {row[column]!r} is not 3 digits")
        if row["inegi_state_code"] != INEGI_STATE:
            errors.append(f"line {line}: inegi_state_code {row['inegi_state_code']!r}, expected {INEGI_STATE!r}")
        for column in ("name_reglamento", "name_inegi"):
            if not row[column].strip() or row[column] != row[column].strip():
                errors.append(f"line {line}: {column} is empty or has surrounding spaces")
        if row["name_reglamento"] != row["name_reglamento"].upper():
            errors.append(f"line {line}: name_reglamento {row['name_reglamento']!r} is not upper case as published")
    return errors


def validate_all(catalog_dir: Path) -> None:
    problems: list[str] = []
    for name, validate in ((CONSTRUCTION_FILE, validate_construction), (MUNICIPALITY_FILE, validate_municipalities)):
        problems += [f"{name}: {message}" for message in validate(read_csv(catalog_dir / name))]
    if problems:
        raise CatalogError("\n".join(problems))


def load(role: str) -> None:
    if not ROLE_RE.match(role):
        raise CatalogError(f"invalid DB_ROLE: {role!r}")
    env = dict(os.environ)
    env.setdefault("PGPORT", "5433")
    env.setdefault("PGDATABASE", "academia")
    subprocess.run(
        ["psql", "-X", "-q", "-v", "ON_ERROR_STOP=1", "--set", f"role={role}", "-f", str(LOAD_SQL)],
        cwd=REPO,  # \copy in the SQL script reads paths relative to the repository root
        env=env,
        check=True,
    )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check-only", action="store_true", help="validate the files and stop")
    args = parser.parse_args(argv)
    try:
        validate_all(REPO / CATALOG_DIR)
        print(f"V1 ok: {CONSTRUCTION_ROWS} construction unit values, {MUNICIPALITY_ROWS} municipalities", flush=True)
        if not args.check_only:
            load(os.environ.get("DB_ROLE", "academia_owner"))
            print("loaded")
    except CatalogError as error:
        print(f"validation failed, database not touched:\n{error}", file=sys.stderr)
        return 1
    except subprocess.CalledProcessError as error:
        print(f"load failed (transaction rolled back): psql exit {error.returncode}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
