# Land values 2027 as Parquet

Public data from Decree 386, *Tablas de valores unitarios de suelo y construcciones 2027*, Gaceta del Gobierno del
Estado de México, 2-Dec-2026, Sección Segunda, Tomo CCXXII No. 101. No geometry, no institutional or personal data.

Built by `data-pipeline/build_land_values_parquet.py` from the CSV files of each municipality folder (checks V1–V5),
with check V6 (`data-pipeline/protocolo_validacion.md`). Rebuilding gives byte-identical files; a test fails if these
files are stale.

| File | One row per | Key |
| --- | --- | --- |
| `homogeneous_areas.parquet` | homogeneous area as printed | municipality + zone + `cod` |
| `blocks.parquet` | block | `block_key` = municipality (3) + zone (2) + block (3), the block level of the cadastral key (Manual Catastral 2024, II.4) |
| `value_bands.parquet` | printed value band | municipality + zone + `cod` + street |
| `MANIFEST.json` | — | source PDF sha256 and URL, sha256 and row count of each file, method version, check V6 |

Every row keeps `source_page`, `source_line` and `pdf_sha256`: open the official PDF at that page to verify it.
The decree does not print geometry, area descriptions, land use class, locality or neighbourhood: those columns do not exist here.

```bash
python3 -m venv .venv && .venv/bin/pip install -r data-pipeline/requirements.txt
.venv/bin/python -I data-pipeline/build_land_values_parquet.py
sha256sum data/land_values/2027/parquet/*.parquet   # compare with MANIFEST.json
```
