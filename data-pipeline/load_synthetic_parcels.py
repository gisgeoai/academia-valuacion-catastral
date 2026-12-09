#!/usr/bin/env python3
"""Validate the 2027 synthetic parcels and their expected results, then load them into the database.

Usage:
    python3 data-pipeline/load_synthetic_parcels.py              # validate, then load
    python3 data-pipeline/load_synthetic_parcels.py --check-only # validate only, no database

The files are data/synthetic/2027/parcels.json (data-pipeline/generate_synthetic_parcels.py) and
expected_results.json (packages/motor-valuacion, `npm run casos`). Validation uses only the standard
library and runs before any connection is opened: if a single check fails, the database is not
touched. It checks that both files describe the same parcels in the same order, and that every input
has the shape the synthetic schema accepts. It never recomputes a figure: the expected results are
the engine's (rule 2 of CLAUDE.md).

The load runs data-pipeline/sql/load_synthetic_parcels.sql through psql in one transaction and is
idempotent. It needs the catalogs and land values of 2027 already loaded (load_catalogs.py and
load_land_values.py), because every parcel references a published zone.

Connection: standard libpq variables, same defaults as db/migrate.sh (Unix socket, port 5433,
database "academia", then SET ROLE to DB_ROLE). No credentials in this file.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from decimal import Decimal
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SYNTHETIC_DIR = Path("data/synthetic/2027")  # relative to REPO; the SQL script uses the same paths
PARCELS_FILE = "parcels.json"
RESULTS_FILE = "expected_results.json"
LOAD_SQL = Path("data-pipeline/sql/load_synthetic_parcels.sql")

FISCAL_YEAR = 2027
SCHEMA_VERSION = 1

# The same rules as the CHECK constraints of migrations 0002 and 0011.
KEY_RE = re.compile(r"^SYN-[A-Z0-9]+(-[A-Z0-9]+)*$")
RECIPE_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
TWO_DIGITS_RE = re.compile(r"^[0-9]{2}$")
THREE_DIGITS_RE = re.compile(r"^[0-9]{3}$")
MEASURE_RE = re.compile(r"^[0-9]+\.[0-9]{2}$")  # two decimals, as the generator writes them
TYPOLOGY_RE = re.compile(r"^[HCIQE][A-Z][1-4]$")
SEMVER_RE = re.compile(r"^[0-9]+\.[0-9]+\.[0-9]+$")
ROLE_RE = re.compile(r"^[a-z_][a-z0-9_]*$")

POSITIONS = {"interior", "intermedio", "esquinero", "frentes-no-contiguos", "cabecero", "manzanero"}
SHAPES = {"regular", "irregular"}
GRADES = {"bueno", "normal", "regular", "malo", "ruinoso"}
UNITS = {"M2", "ML", "M3", "KG", "TON"}
LAND_REQUIRED = {"position", "shape", "frontage_m", "depth_m", "area_m2"}
LAND_OPTIONAL = {"inscribed_area_m2", "slope_height_m", "usable_area_m2"}
BUILDING_KEYS = {"typology", "unit", "quantity", "age_years", "conservation", "levels"}


class SyntheticError(Exception):
    """A synthetic file failed validation; the message lists every problem found."""


def read_json(path: Path) -> dict:
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def _measure(value: object) -> bool:
    return isinstance(value, str) and MEASURE_RE.match(value) is not None


def _whole(value: object, minimum: int) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and value >= minimum


def validate_location(key: str, location: dict) -> list[str]:
    problems: list[str] = []
    if not THREE_DIGITS_RE.match(str(location.get("municipality_code"))):
        problems.append(f"{key}: municipality_code must be three digits")
    if not TWO_DIGITS_RE.match(str(location.get("zone"))):
        problems.append(f"{key}: zone must be two digits")
    if not THREE_DIGITS_RE.match(str(location.get("block"))):
        problems.append(f"{key}: block must be three digits")
    street = location.get("main_access_street")
    band = location.get("band_code")
    new_block = location.get("new_block_containing_area")
    if street is not None and (not isinstance(street, str) or not street.strip()):
        problems.append(f"{key}: main_access_street must be null or a non-empty name")
    if band is not None and (street is None or not THREE_DIGITS_RE.match(str(band))):
        problems.append(f"{key}: band_code must be three digits and needs a main_access_street")
    if new_block is not None and (band is not None or not THREE_DIGITS_RE.match(str(new_block))):
        problems.append(f"{key}: new_block_containing_area must be three digits and has no band")
    return problems


def validate_land(key: str, land: dict) -> list[str]:
    problems: list[str] = []
    missing = LAND_REQUIRED - land.keys()
    unknown = land.keys() - LAND_REQUIRED - LAND_OPTIONAL
    if missing or unknown:
        return [f"{key}: land fields missing {sorted(missing)} or unknown {sorted(unknown)}"]
    if land["position"] not in POSITIONS:
        problems.append(f"{key}: unknown position {land['position']!r}")
    if land["shape"] not in SHAPES:
        problems.append(f"{key}: unknown shape {land['shape']!r}")
    for name in sorted(land.keys() - {"position", "shape"}):
        if not _measure(land[name]):
            problems.append(f"{key}: {name} must be a decimal string with two places")
    if problems:
        return problems
    area = Decimal(land["area_m2"])  # compared only; the database stores the string as published
    if area <= 0 or Decimal(land["frontage_m"]) <= 0 or Decimal(land["depth_m"]) <= 0:
        problems.append(f"{key}: frontage, depth and area must be greater than zero")
    if (land["shape"] == "irregular") != ("inscribed_area_m2" in land):
        problems.append(f"{key}: an inscribed area goes with an irregular shape, and only with it")
    if "inscribed_area_m2" in land and not Decimal(0) < Decimal(land["inscribed_area_m2"]) < area:
        problems.append(f"{key}: inscribed_area_m2 must be between zero and the surface")
    if "usable_area_m2" in land and not 0 <= Decimal(land["usable_area_m2"]) < area:
        problems.append(f"{key}: usable_area_m2 must be at least zero and less than the surface")
    return problems


def validate_buildings(key: str, buildings: object) -> list[str]:
    if not isinstance(buildings, list):
        return [f"{key}: buildings must be a list"]
    problems: list[str] = []
    for number, building in enumerate(buildings, start=1):
        where = f"{key} building {number}"
        if not isinstance(building, dict) or building.keys() != BUILDING_KEYS:
            problems.append(f"{where}: fields must be exactly {sorted(BUILDING_KEYS)}")
            continue
        if not TYPOLOGY_RE.match(str(building["typology"])):
            problems.append(f"{where}: typology {building['typology']!r} is not a published code shape")
        if building["unit"] not in UNITS:
            problems.append(f"{where}: unknown unit {building['unit']!r}")
        if not _measure(building["quantity"]) or Decimal(building["quantity"]) <= 0:
            problems.append(f"{where}: quantity must be a positive decimal string with two places")
        if not _whole(building["age_years"], 0):
            problems.append(f"{where}: age_years must be a whole number, zero or more")
        if building["conservation"] not in GRADES:
            problems.append(f"{where}: unknown conservation grade {building['conservation']!r}")
        if not _whole(building["levels"], 1):
            problems.append(f"{where}: levels must be a whole number, one or more")
    return problems


def validate_parcel(parcel: dict) -> list[str]:
    key = str(parcel.get("synthetic_key"))
    problems: list[str] = []
    if not KEY_RE.match(key):
        problems.append(f"{key}: synthetic_key must start with SYN-")
    if not RECIPE_RE.match(str(parcel.get("recipe"))):
        problems.append(f"{key}: recipe must be lower-case words joined by hyphens")
    if not _whole(parcel.get("difficulty"), 1) or parcel["difficulty"] > 5:
        problems.append(f"{key}: difficulty must be 1 to 5")
    problems += validate_location(key, parcel.get("location") or {})
    problems += validate_land(key, parcel.get("land") or {})
    problems += validate_buildings(key, parcel.get("buildings"))
    return problems


def validate_documents(parcels_doc: dict, results_doc: dict) -> list[str]:
    problems: list[str] = []
    for name, document in ((PARCELS_FILE, parcels_doc), (RESULTS_FILE, results_doc)):
        if document.get("schema_version") != SCHEMA_VERSION or document.get("fiscal_year") != FISCAL_YEAR:
            problems.append(f"{name}: expected schema_version {SCHEMA_VERSION} and fiscal_year {FISCAL_YEAR}")
    if not SEMVER_RE.match(str(results_doc.get("engine_version"))):
        problems.append(f"{RESULTS_FILE}: engine_version must be MAJOR.MINOR.PATCH")

    parcels = parcels_doc.get("parcels") or []
    results = results_doc.get("results") or []
    if not parcels:
        problems.append(f"{PARCELS_FILE}: no parcels")
    keys = [p.get("synthetic_key") for p in parcels]
    duplicated = sorted({k for k in keys if keys.count(k) > 1})
    if duplicated:
        problems.append(f"{PARCELS_FILE}: repeated synthetic_key {duplicated}")

    # The expected results must be those of these very parcels: same keys, same order, same recipe.
    paired = [(p.get("synthetic_key"), p.get("recipe")) for p in parcels]
    result_pairs = [(r.get("synthetic_key"), r.get("recipe")) for r in results]
    if paired != result_pairs:
        problems.append(
            f"{RESULTS_FILE} does not match {PARCELS_FILE}: regenerate it with `npm run casos` "
            "in packages/motor-valuacion"
        )
    for result in results:
        if not isinstance(result.get("outcome"), str):
            problems.append(f"{RESULTS_FILE}: {result.get('synthetic_key')} has no outcome")

    for parcel in parcels:
        problems += validate_parcel(parcel)
    return problems


def validate_all(synthetic_dir: Path) -> int:
    parcels_doc = read_json(synthetic_dir / PARCELS_FILE)
    results_doc = read_json(synthetic_dir / RESULTS_FILE)
    problems = validate_documents(parcels_doc, results_doc)
    if problems:
        raise SyntheticError("\n".join(problems))
    return len(parcels_doc["parcels"])


def load(role: str) -> None:
    if not ROLE_RE.match(role):
        raise SyntheticError(f"invalid DB_ROLE: {role!r}")
    env = dict(os.environ)
    env.setdefault("PGPORT", "5433")
    env.setdefault("PGDATABASE", "academia")
    subprocess.run(
        ["psql", "-X", "-q", "-v", "ON_ERROR_STOP=1", "--set", f"role={role}", "-f", str(LOAD_SQL)],
        cwd=REPO,  # the SQL script reads the JSON files relative to the repository root
        env=env,
        check=True,
    )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check-only", action="store_true", help="validate the files and stop")
    args = parser.parse_args(argv)
    try:
        count = validate_all(REPO / SYNTHETIC_DIR)
        print(f"ok: {count} synthetic parcels with their expected results", flush=True)
        if not args.check_only:
            load(os.environ.get("DB_ROLE", "academia_owner"))
            print("loaded")
    except (SyntheticError, OSError, json.JSONDecodeError) as error:
        print(f"validation failed, database not touched:\n{error}", file=sys.stderr)
        return 1
    except subprocess.CalledProcessError as error:
        print(f"load failed (transaction rolled back): psql exit {error.returncode}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
