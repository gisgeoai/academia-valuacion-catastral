# db

Database schema for the lab copy of the project data ([ADR-09](../docs/adr/ADR-09-database-design.md)).
In phases 1–2 the database is a **derived, disposable copy** of `data/`: the repository is the source
of truth, and no cadastral value is computed in SQL.

| Path | Purpose |
| --- | --- |
| `migrations/NNNN_name.sql` | Schema changes, applied in order. Never edit an applied migration; add a new one. |
| `migrate.sh` | Applies pending migrations, one transaction each, and records them in `public.schema_migration` with their sha256. |
| `tests/test_*.sql` | SQL tests; each file runs in a transaction that is rolled back. |
| `tests/run.sh` | Runs all tests and prints `ok - …` per check. |
| `ci/bootstrap.sql` | CI only: creates the role, database and schemas that the lab template provides (`postgis/postgis:18-3.7` container). |

## Usage (local lab)

```bash
bash db/migrate.sh      # apply pending migrations
bash db/tests/run.sh    # run the tests (leave no data behind)
```

Defaults: Unix socket, port `5433`, database `academia`, then `SET ROLE academia_owner`.
Override with the standard libpq variables (`PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`) and `DB_ROLE`.
Passwords go in `~/.pgpass`, never in this repository.

## Conventions

- Identifiers in English, `snake_case`, singular tables; official text (municipality and street names) in Spanish as published.
- `uuid` keys from `uuidv7()` (PostgreSQL 18); money and unit values `numeric(14,2)`; undivided shares (indivisos) in percent `numeric(8,5)`, adding up to exactly 100 (Manual Catastral 2024, IV.4.3).
- An edition of the value tables is `draft`, `validated` or `in_force` (migration 0010; [reglas de valuación](../docs/reglas-valuacion.md) section 6.1): publication does not put it in force, 1 January does (CFEM art. 195). Only `data-pipeline/promote_edition.py` moves that state, and only with the V1–V5 evidence in `catalog.validation_run`.
- Validity as `effective_from` / `effective_to` (exclusive, `NULL` = in force) with a generated `valid_during` range; periods cannot overlap (`WITHOUT OVERLAPS`, needs `btree_gist`).
- Every catalog row cites its `source_document` and page. Rows are reloaded rather than edited, so tables carry `created_at` only; `updated_at` arrives with the `app` schema in phase 3.
- Synthetic parcel keys start with `SYN-`; real cadastral keys never enter this database.
- The synthetic schema holds every input the engine takes (migration 0011): block, main access, band code, new block, position, shape, inscribed area, slope height and usable area of the parcel; typology code, unit, quantity and order of each building. The expected result of each parcel is stored as the engine wrote it, never computed in SQL. `data-pipeline/load_synthetic_parcels.py` loads `data/synthetic/2027/` ([README](../data/synthetic/2027/README.md)).
- Two code systems coexist: the state cadastral codes of the Manual Catastral del Estado de México (2024) — municipality, zone, block, homogeneous area, value band, street key — and the INEGI Marco Geoestadístico codes (state, municipality, locality, AGEB, block) for federal integration. For example, Toluca is `101` in the clave catastral and `15`/`106` in INEGI.
- The federal Clave Única Catastral is not modeled yet: add it once its official format is published and verified.
