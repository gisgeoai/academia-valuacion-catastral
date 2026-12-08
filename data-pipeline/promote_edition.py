#!/usr/bin/env python3
"""Move an edition of the value tables to its next state, only with the evidence the protocol requires.

Usage:
    python3 data-pipeline/promote_edition.py --year 2027 --to validated
    python3 data-pipeline/promote_edition.py --year 2027 --to validated --check-only
    python3 data-pipeline/promote_edition.py --year 2027 --to in_force

States (docs/reglas-valuacion.md section 6.1, migration 0010):
    draft      extracted from the decree, cross-check not complete; the engine does not appraise with it;
    validated  layers V1-V5 of data-pipeline/protocolo_validacion.md pass with no differences for every
               municipality of the jurisdiction; the engine appraises only in an explicit practice mode;
    in_force   published and effective_from reached, that is >= 1 January of the exercise
               (CFEM art. 195 section III, last paragraph); the engine appraises.

What this script never does: it does not run the layers (that is build_land_values.py and
load_land_values.py), it does not write or change a validation run, it does not touch a value, and it
does not invent evidence. It reads what catalog.validation_run already holds and refuses the promotion
when a layer is missing, has a failed run or does not cover every municipality. It is idempotent:
promoting an edition that is already in the target state changes nothing and succeeds.

Connection: standard libpq variables, same defaults as the loaders (Unix socket, port 5433, database
"academia", then SET ROLE to DB_ROLE). No credentials in this file.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
EVIDENCE_SQL = REPO / "data-pipeline/sql/edition_evidence.sql"
PROMOTE_SQL = REPO / "data-pipeline/sql/promote_edition.sql"

CHECKS = ("V1", "V2", "V3", "V4", "V5")
# Target state -> the state an edition must be in to reach it.
PREVIOUS_STATE = {"validated": "draft", "in_force": "validated"}
ROLE_RE = re.compile(r"^[a-z_][a-z0-9_]*$")


class PromoteError(Exception):
    """Something that stops the promotion; the database is left untouched."""


def evidence_problems(evidence: dict, target: str, today: dt.date) -> list[str]:
    """Reasons why the edition cannot reach `target`. Empty list means it can (or already is there).

    Pure: it only reads the JSON that edition_evidence.sql returns, so it is tested without a database.
    """
    if target not in PREVIOUS_STATE:
        raise PromoteError(f"unknown target state {target!r}")
    problems: list[str] = []
    status = evidence.get("status")
    allowed = (PREVIOUS_STATE[target], target)  # the previous state, or already there
    if status not in allowed:
        problems.append(
            f"the edition is {status!r}: only {PREVIOUS_STATE[target]!r} (or {target!r} again) can become {target!r}"
        )

    # Every layer must be present, with no failed run, and cover every municipality of the jurisdiction.
    municipalities = evidence.get("municipalities") or 0
    if municipalities < 1:
        problems.append("the jurisdiction has no municipalities in the catalog")
    checks = evidence.get("checks") or {}
    for code in CHECKS:
        run = checks.get(code)
        if not run:
            problems.append(f"{code} has no validation run")
            continue
        if run.get("failed"):
            problems.append(f"{code} has {run['failed']} failed run(s)")
        if not run.get("passed"):
            problems.append(f"{code} has no passed run")
        covered = run.get("municipalities") or 0
        if municipalities and covered != municipalities:
            problems.append(f"{code} covers {covered} of {municipalities} municipalities")

    # An edition is in force from 1 January of its exercise, never before (CFEM art. 195).
    if target == "in_force":
        effective_from = evidence.get("effective_from")
        if not effective_from:
            problems.append("the edition has no effective_from")
        elif dt.date.fromisoformat(str(effective_from)) > today:
            problems.append(
                f"the edition takes effect on {effective_from}, after {today.isoformat()}: "
                "it cannot be in force yet (CFEM art. 195)"
            )
    return problems


def report(evidence: dict) -> str:
    """One readable block with the state of the edition and its layers."""
    lines = [
        f"{evidence.get('jurisdiction')} {evidence.get('year')} ({evidence.get('decree')}): "
        f"status {evidence.get('status')!r}, effective from {evidence.get('effective_from')}",
        f"municipalities in the catalog: {evidence.get('municipalities')}",
    ]
    checks = evidence.get("checks") or {}
    for code in CHECKS:
        run = checks.get(code)
        lines.append(
            f"  {code}: no run" if not run else
            f"  {code}: {run.get('passed', 0)} passed, {run.get('failed', 0)} failed, "
            f"{run.get('municipalities', 0)} municipalities"
        )
    return "\n".join(lines)


def _psql(sql_file: Path, role: str, variables: dict[str, str]) -> str:
    if not ROLE_RE.match(role):
        raise PromoteError(f"invalid DB_ROLE: {role!r}")
    env = dict(os.environ)
    env.setdefault("PGPORT", "5433")
    env.setdefault("PGDATABASE", "academia")
    command = ["psql", "-X", "-q", "-tA", "-v", "ON_ERROR_STOP=1", "--set", f"role={role}"]
    for name, value in variables.items():
        command += ["--set", f"{name}={value}"]
    command += ["-f", str(sql_file)]
    try:
        done = subprocess.run(command, env=env, check=True, stdout=subprocess.PIPE, text=True)
    except subprocess.CalledProcessError as error:
        raise PromoteError(f"psql exit {error.returncode} running {sql_file.name}") from error
    return done.stdout


def read_evidence(jurisdiction: str, year: int, role: str) -> dict:
    output = _psql(EVIDENCE_SQL, role, {"jurisdiction": jurisdiction, "year": str(year)}).strip()
    if not output:
        raise PromoteError(f"no edition {jurisdiction} {year} in the database")
    return json.loads(output.splitlines()[-1])


def promote(jurisdiction: str, year: int, target: str, role: str) -> dict:
    output = _psql(PROMOTE_SQL, role, {
        "jurisdiction": jurisdiction,
        "year": str(year),
        "from_status": PREVIOUS_STATE[target],
        "to_status": target,
    }).strip()
    if not output:
        raise PromoteError("the edition disappeared while it was being promoted")
    return json.loads(output.splitlines()[-1])


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--jurisdiction", default="MX-MEX", help="ISO 3166-2 code, default MX-MEX")
    parser.add_argument("--year", type=int, required=True, help="exercise of the edition, e.g. 2027")
    parser.add_argument("--to", dest="target", required=True, choices=sorted(PREVIOUS_STATE),
                        help="state to reach")
    parser.add_argument("--check-only", action="store_true", help="report the evidence and stop")
    parser.add_argument("--today", help="date used for the in_force check (ISO, for testing)")
    args = parser.parse_args(argv)

    role = os.environ.get("DB_ROLE", "academia_owner")
    today = dt.date.fromisoformat(args.today) if args.today else dt.date.today()
    try:
        if not ROLE_RE.match(role):
            raise PromoteError(f"invalid DB_ROLE: {role!r}")
        evidence = read_evidence(args.jurisdiction, args.year, role)
        print(report(evidence))
        problems = evidence_problems(evidence, args.target, today)
        if problems:
            raise PromoteError("the edition stays as it is:\n  - " + "\n  - ".join(problems))
        if evidence.get("status") == args.target:
            print(f"already {args.target}: nothing to change")
            return 0
        if args.check_only:
            print(f"ready to become {args.target} (nothing written: --check-only)")
            return 0
        after = promote(args.jurisdiction, args.year, args.target, role)
        if after.get("status") != args.target:
            raise PromoteError(f"the edition is {after.get('status')!r}, not {args.target!r}: nothing was changed")
    except (PromoteError, json.JSONDecodeError, ValueError) as error:
        print(error, file=sys.stderr)
        return 1
    print(f"{args.jurisdiction} {args.year} is now {args.target}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
