#!/usr/bin/env bash
# Run the SQL tests in db/tests. Each file opens a transaction and rolls it back,
# so tests never leave data behind. Same connection defaults as db/migrate.sh.
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export PGPORT="${PGPORT:-5433}" PGDATABASE="${PGDATABASE:-academia}"
role="${DB_ROLE:-academia_owner}"
[[ "$role" =~ ^[a-z_][a-z0-9_]*$ ]] || { echo "invalid DB_ROLE: $role" >&2; exit 2; }

shopt -s nullglob
files=("$here"/test_*.sql)
(( ${#files[@]} > 0 )) || { echo "no tests found in $here" >&2; exit 1; }

failed=0
for file in "${files[@]}"; do
    echo "== $(basename "$file")"
    if ! psql -X -q -v ON_ERROR_STOP=1 -v VERBOSITY=terse --set "role=$role" -f "$file" 2>&1 \
        | sed -E 's/^psql:[^ ]+ NOTICE:  //'; then
        failed=1
    fi
done

if (( failed )); then
    echo "FAILED"
    exit 1
fi
echo "ALL TESTS PASSED"
