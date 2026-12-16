#!/usr/bin/env python3
"""Register the official documents the site cites in catalog.source_document.

Usage:
    python3 data-pipeline/load_source_documents.py              # validate, then load
    python3 data-pipeline/load_source_documents.py --check-only # validate only, no database

The documents come from data/sources/citation_pages.json (title, publication, kind, date, the URL
served and the sha256 of the exact file, verified on 2026-12-15). Validation uses only the standard
library and runs before any connection is opened: if a single check fails, the database is not
touched. The load runs data-pipeline/sql/load_source_documents.sql through psql in one transaction.

Idempotent and conservative: a document whose sha256 is already registered is left as it is
(ON CONFLICT DO NOTHING), so this loader never rewrites the rows that load_catalogs.py owns
(Decree 386 and the Reglamento, which the 2027 edition and the municipalities point to).

Connection: standard libpq variables, same defaults as db/migrate.sh (Unix socket, port 5433,
database "academia", then SET ROLE to DB_ROLE). No credentials in this file.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import os
import re
import subprocess
import sys
from datetime import date
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
INDEX_FILE = Path("data/sources/citation_pages.json")
LOAD_SQL = Path("data-pipeline/sql/load_source_documents.sql")

PUBLISHER = "Gobierno del Estado de Mexico"  # same spelling as load_catalogs.sql
KINDS = {"gazette", "code", "manual", "regulation", "dataset"}  # source_document_kind_check
REQUIRED = ("title", "publication", "kind", "published_on", "url", "sha256")
CSV_HEADER = ["kind", "title", "publisher", "published_on", "sha256", "url", "retrieved_on"]

SHA256_RE = re.compile(r"^[0-9a-f]{64}$")  # source_document_sha256_check
ISO_DATE_RE = re.compile(r"^[0-9]{4}-[0-9]{2}-[0-9]{2}$")
ROLE_RE = re.compile(r"^[a-z_][a-z0-9_]*$")


class SourceError(Exception):
    """The index failed validation; the message lists every problem found."""


def read_index(path: Path) -> dict:
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def validate(documents: dict) -> list[str]:
    """Problems in the documents of the index; an empty list means they can be loaded."""
    errors: list[str] = []
    seen: dict[str, str] = {}
    for key, doc in documents.items():
        missing = [field for field in REQUIRED if field not in doc]
        if missing:
            errors.append(f"{key}: missing {', '.join(missing)}")
            continue
        if not str(doc["title"]).strip():
            errors.append(f"{key}: empty title")
        if doc["kind"] not in KINDS:
            errors.append(f"{key}: kind {doc['kind']!r} not in {sorted(KINDS)}")
        if not ISO_DATE_RE.match(str(doc["published_on"])):
            errors.append(f"{key}: published_on {doc['published_on']!r} is not YYYY-MM-DD")
        else:
            try:
                date.fromisoformat(doc["published_on"])
            except ValueError:
                errors.append(f"{key}: published_on {doc['published_on']!r} is not a date")
        if not str(doc["url"]).startswith("https://"):
            errors.append(f"{key}: url must start with https://")
        if not SHA256_RE.match(str(doc["sha256"])):
            errors.append(f"{key}: sha256 is not 64 lowercase hex digits")
        elif doc["sha256"] in seen:
            errors.append(f"{key}: duplicate sha256 (also {seen[doc['sha256']]})")
        else:
            seen[doc["sha256"]] = key
    return errors


def to_csv(documents: dict, retrieved_on: str = "") -> str:
    """One CSV row per document, in the columns of the staging table of the SQL script."""
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(CSV_HEADER)
    for doc in documents.values():
        title = f"{doc['title'].strip()} ({doc['publication'].strip()})"
        writer.writerow([doc["kind"], title, PUBLISHER, doc["published_on"], doc["sha256"], doc["url"], retrieved_on])
    return out.getvalue()


def load(role: str, payload: str) -> None:
    if not ROLE_RE.match(role):
        raise SourceError(f"invalid DB_ROLE: {role!r}")
    env = dict(os.environ)
    env.setdefault("PGPORT", "5433")
    env.setdefault("PGDATABASE", "academia")
    subprocess.run(
        ["psql", "-X", "-q", "-v", "ON_ERROR_STOP=1", "--set", f"role={role}", "-f", str(LOAD_SQL)],
        cwd=REPO,
        env=env,
        input=payload,  # read by \copy ... FROM pstdin
        text=True,
        check=True,
    )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--check-only", action="store_true", help="validate the index and stop")
    args = parser.parse_args(argv)
    try:
        index = read_index(REPO / INDEX_FILE)
        documents = index["documents"]
        problems = validate(documents)
        if not ISO_DATE_RE.match(str(index.get("verified_on", ""))):
            problems.append("verified_on is not YYYY-MM-DD")
        if problems:
            raise SourceError("\n".join(problems))
        print(f"ok: {len(documents)} source documents in {INDEX_FILE}", flush=True)
        if not args.check_only:
            load(os.environ.get("DB_ROLE", "academia_owner"), to_csv(documents, index["verified_on"]))
    except SourceError as error:
        print(f"validation failed, database not touched:\n{error}", file=sys.stderr)
        return 1
    except subprocess.CalledProcessError as error:
        print(f"load failed (transaction rolled back): psql exit {error.returncode}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
