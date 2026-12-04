#!/usr/bin/env bash
# Apply pending migrations from db/migrations in order, one transaction per file.
#
# Connection: standard libpq variables (PGHOST, PGPORT, PGDATABASE, PGUSER). Defaults target the
# local lab: Unix socket, port 5433, database "academia", then SET ROLE to DB_ROLE.
# Passwords go in ~/.pgpass, never in this repository.
#
# Applied migrations are recorded in public.schema_migration with their sha256. A migration that
# changes after being applied stops the run: write a new migration instead of editing an old one.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export PGPORT="${PGPORT:-5433}" PGDATABASE="${PGDATABASE:-academia}"
role="${DB_ROLE:-academia_owner}"
[[ "$role" =~ ^[a-z_][a-z0-9_]*$ ]] || { echo "invalid DB_ROLE: $role" >&2; exit 2; }

run_psql() { psql -X -q -v ON_ERROR_STOP=1 --set "role=$role" "$@"; }

run_psql <<'SQL'
SET ROLE :"role";
SET client_min_messages = warning;
CREATE TABLE IF NOT EXISTS public.schema_migration (
    version     text        PRIMARY KEY,
    sha256      text        NOT NULL,
    applied_at  timestamptz NOT NULL DEFAULT now()
);
SQL

shopt -s nullglob
files=("$here"/migrations/[0-9][0-9][0-9][0-9]_*.sql)
(( ${#files[@]} > 0 )) || { echo "no migrations found in $here/migrations" >&2; exit 1; }

for file in "${files[@]}"; do
    version="$(basename "$file" .sql)"
    [[ "$version" =~ ^[0-9]{4}_[a-z0-9_]+$ ]] || { echo "bad migration name: $version" >&2; exit 2; }
    sum="$(sha256sum "$file" | cut -d' ' -f1)"

    applied="$(run_psql -tA --set "version=$version" <<'SQL'
SET ROLE :"role";
SELECT sha256 FROM public.schema_migration WHERE version = :'version';
SQL
)"
    if [[ -n "$applied" ]]; then
        if [[ "$applied" != "$sum" ]]; then
            echo "ERROR: $version changed after it was applied (recorded $applied, file $sum)" >&2
            exit 1
        fi
        echo "skip   $version"
        continue
    fi

    run_psql --set "version=$version" --set "sha256=$sum" --set "file=$file" <<'SQL'
BEGIN;
SET LOCAL ROLE :"role";
\i :file
INSERT INTO public.schema_migration (version, sha256) VALUES (:'version', :'sha256');
COMMIT;
SQL
    echo "apply  $version"
done
