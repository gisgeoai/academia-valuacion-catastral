#!/usr/bin/env python3
"""Validate the 2027 synthetic condominiums and their expected results, then load them into the database.

Usage:
    python3 data-pipeline/load_synthetic_condominiums.py              # validate, then load
    python3 data-pipeline/load_synthetic_condominiums.py --check-only # validate only, no database

The files are data/synthetic/2027/condominiums.json (data-pipeline/generate_synthetic_condominiums.py)
and expected_condominium_results.json (packages/motor-valuacion, `npm run casos`). Validation uses
only the standard library and runs before any connection is opened: if a single check fails, the
database is not touched. It checks that both files describe the same condominiums in the same order,
that every input has the shape the synthetic schema accepts (migration 0012), and that no key is
also a parcel of parcels.json, since both live in synthetic.parcel. It never recomputes a figure and
never judges the indivisos: whether they close at 100 % is the engine's call (RCAT art. 63 fr. IV),
and three exercises declare indivisos that do not on purpose.

The load runs data-pipeline/sql/load_synthetic_condominiums.sql through psql in one transaction and
is idempotent. It needs the catalogs and land values of 2027 already loaded, like the parcels.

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

import load_synthetic_parcels as parcels

REPO = parcels.REPO
SYNTHETIC_DIR = parcels.SYNTHETIC_DIR
CONDOMINIUMS_FILE = "condominiums.json"
RESULTS_FILE = "expected_condominium_results.json"
LOAD_SQL = Path("data-pipeline/sql/load_synthetic_condominiums.sql")

# The same rules as the CHECK constraints of migration 0012.
MODALITIES = {"horizontal", "vertical", "mixto"}
PARTS = {"horizontal", "vertical"}
UNDIVIDED_SOURCES = {"memoria-descriptiva", "asamblea"}
SHARE_RE = re.compile(r"^[0-9]{1,3}\.[0-9]{5}$")  # percent with five decimals, numeric(8,5)
UNIT_KEYS = {"unit_code", "part", "private_land_m2", "undivided_share_pct", "buildings"}

SyntheticError = parcels.SyntheticError


def _positive_measure(value: object) -> bool:
    return parcels._measure(value) and Decimal(value) > 0  # type: ignore[arg-type]


def validate_unit(key: str, modality: str, unit: object) -> list[str]:
    if not isinstance(unit, dict) or unit.keys() != UNIT_KEYS:
        return [f"{key}: every unit has exactly the fields {sorted(UNIT_KEYS)}"]
    where = f"{key} unit {unit['unit_code']!r}"
    problems: list[str] = []
    if not isinstance(unit["unit_code"], str) or not unit["unit_code"].strip():
        problems.append(f"{key}: a unit_code is blank")
    part = unit["part"]
    if part not in PARTS:
        problems.append(f"{where}: unknown part {part!r}")
    elif modality in PARTS and part != modality:
        problems.append(f"{where}: in a {modality} condominium every unit is {modality}")
    land = unit["private_land_m2"]
    if land is not None:
        if not _positive_measure(land):
            problems.append(f"{where}: private_land_m2 must be null or a positive decimal with two places")
        elif part == "vertical":
            problems.append(f"{where}: a vertical unit has no private land (RCAT art. 63 fr. II)")
    share = unit["undivided_share_pct"]
    if share is not None and (
        not isinstance(share, str) or not SHARE_RE.match(share) or not 0 < Decimal(share) <= 100
    ):
        problems.append(f"{where}: undivided_share_pct must be null or a percent above 0 and up to 100, five places")
    problems += parcels.validate_buildings(where, unit["buildings"])
    return problems


def validate_condominium(condominium: dict) -> list[str]:
    key = str(condominium.get("synthetic_key"))
    problems: list[str] = []
    if not parcels.KEY_RE.match(key):
        problems.append(f"{key}: synthetic_key must start with SYN-")
    if not parcels.RECIPE_RE.match(str(condominium.get("recipe"))):
        problems.append(f"{key}: recipe must be lower-case words joined by hyphens")
    if not parcels._whole(condominium.get("difficulty"), 1) or condominium["difficulty"] > 5:
        problems.append(f"{key}: difficulty must be 1 to 5")
    problems += parcels.validate_location(key, condominium.get("location") or {})

    modality = condominium.get("modality")
    if modality not in MODALITIES:
        problems.append(f"{key}: unknown modality {modality!r}")
    if not _positive_measure(condominium.get("land_area_m2")):
        problems.append(f"{key}: land_area_m2 must be a positive decimal with two places")
    total = condominium.get("total_construction_m2")
    if total is not None and not _positive_measure(total):
        problems.append(f"{key}: total_construction_m2 must be null or a positive decimal with two places")

    units = condominium.get("units")
    if not isinstance(units, list) or not units:
        return problems + [f"{key}: a condominium has at least one unit"]
    for unit in units:
        problems += validate_unit(key, str(modality), unit)
    codes = [u.get("unit_code") for u in units if isinstance(u, dict)]
    repeated = sorted({c for c in codes if codes.count(c) > 1})
    if repeated:
        problems.append(f"{key}: repeated unit_code {repeated}")

    # The source names the document the declared indivisos come from, so it goes with them.
    declares = any(isinstance(u, dict) and u.get("undivided_share_pct") is not None for u in units)
    source = condominium.get("undivided_source")
    if source is not None and source not in UNDIVIDED_SOURCES:
        problems.append(f"{key}: unknown undivided_source {source!r}")
    elif (source is not None) != declares:
        problems.append(f"{key}: undivided_source is declared exactly when a unit declares its indiviso")

    problems += parcels.validate_buildings(f"{key} common", condominium.get("common_buildings"))
    return problems


def validate_documents(condominiums_doc: dict, results_doc: dict, parcel_keys: set[str]) -> list[str]:
    problems: list[str] = []
    for name, document in ((CONDOMINIUMS_FILE, condominiums_doc), (RESULTS_FILE, results_doc)):
        if (
            document.get("schema_version") != parcels.SCHEMA_VERSION
            or document.get("fiscal_year") != parcels.FISCAL_YEAR
        ):
            problems.append(
                f"{name}: expected schema_version {parcels.SCHEMA_VERSION} and fiscal_year {parcels.FISCAL_YEAR}"
            )
    if not parcels.SEMVER_RE.match(str(results_doc.get("engine_version"))):
        problems.append(f"{RESULTS_FILE}: engine_version must be MAJOR.MINOR.PATCH")

    condominiums = condominiums_doc.get("condominiums") or []
    results = results_doc.get("results") or []
    if not condominiums:
        problems.append(f"{CONDOMINIUMS_FILE}: no condominiums")
    keys = [c.get("synthetic_key") for c in condominiums]
    duplicated = sorted({k for k in keys if keys.count(k) > 1})
    if duplicated:
        problems.append(f"{CONDOMINIUMS_FILE}: repeated synthetic_key {duplicated}")
    shared = sorted(set(keys) & parcel_keys)
    if shared:
        problems.append(f"{CONDOMINIUMS_FILE}: keys also used by a parcel of {parcels.PARCELS_FILE}: {shared}")

    # The expected results must be those of these very condominiums: same keys, order and recipe.
    paired = [(c.get("synthetic_key"), c.get("recipe")) for c in condominiums]
    result_pairs = [(r.get("synthetic_key"), r.get("recipe")) for r in results]
    if paired != result_pairs:
        problems.append(
            f"{RESULTS_FILE} does not match {CONDOMINIUMS_FILE}: regenerate it with `npm run casos` "
            "in packages/motor-valuacion"
        )
    for result in results:
        if not isinstance(result.get("outcome"), str):
            problems.append(f"{RESULTS_FILE}: {result.get('synthetic_key')} has no outcome")

    for condominium in condominiums:
        problems += validate_condominium(condominium)
    return problems


def validate_all(synthetic_dir: Path) -> int:
    condominiums_doc = parcels.read_json(synthetic_dir / CONDOMINIUMS_FILE)
    results_doc = parcels.read_json(synthetic_dir / RESULTS_FILE)
    parcel_keys = {p.get("synthetic_key") for p in parcels.read_json(synthetic_dir / parcels.PARCELS_FILE)["parcels"]}
    problems = validate_documents(condominiums_doc, results_doc, parcel_keys)
    if problems:
        raise SyntheticError("\n".join(problems))
    return len(condominiums_doc["condominiums"])


def load(role: str) -> None:
    if not parcels.ROLE_RE.match(role):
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
        print(f"ok: {count} synthetic condominiums with their expected results", flush=True)
        if not args.check_only:
            load(os.environ.get("DB_ROLE", "academia_owner"))
            print("loaded")
    except (SyntheticError, OSError, json.JSONDecodeError, KeyError) as error:
        print(f"validation failed, database not touched:\n{error}", file=sys.stderr)
        return 1
    except subprocess.CalledProcessError as error:
        print(f"load failed (transaction rolled back): psql exit {error.returncode}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
