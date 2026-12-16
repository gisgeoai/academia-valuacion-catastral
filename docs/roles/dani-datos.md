# Dani · `dani-datos`

Data engineer, Python (8 years). Profile skill: `perfil-dani-datos`.
Superagent when one is requested: `dani-datos`.

## Intervention level
**Owner** of `data-pipeline/` and `data/`: extraction, validation V1–V5, catalogs, lab database
loads and synthetic data. Never produces a cadastral value.

- Intervenes when: a table is extracted or validated, a catalog or synthetic dataset is built or
  loaded, a figure must be cross-checked against the official PDF.
- Does not intervene: the engine or the web.

## How the main session takes this role
1. Say «Rol: Dani» and load `perfil-dani-datos`.
2. Working skills: `notebooklm` (V5 and locating passages only).
3. Guard mode: **datos**.
4. Read only the layer of `data-pipeline/protocolo_validacion.md` the task runs.
5. Edits: yes, `data-pipeline/` and `data/`. Loads only through `db/migrate.sh` and loaders.

## Reading the Decree 386 tables: codes and keys
Checked on 16 Dec 2026 against the official PDFs. The Decree has no legend for its columns; the
Manual Catastral (2024) defines them.

| Decree 386 column | What it is | Source |
| --- | --- | --- |
| `ZONA` | Cadastral zone, 2 digits | Manual, p. 99 (SIG layer «Zona Catastral», field «Zona», text 2) |
| `MANZANAS` | Blocks of the zone that form the area or touch the band | Decree 386, each municipality's table |
| `COD` in the table «ÁREA HOMOGÉNEA» | Number of the homogeneous area, 3 digits from 001 to 999 («085») | Manual, p. 119; p. 99 (layer «Área Homogénea», field «Homogénea», text 3, «Número de Área»); p. 105 (label «Código de área homogénea»); p. 172 (code «de acuerdo con la cartografía catastral y el alfanumérico del padrón») |
| `Tipo` | Type of area: a letter for the land use and a digit for its hierarchy level («H 2») | Manual, p. 119 (levels per CFEM art. 193); p. 99 (field «Tipo», text 2) |
| `COD` in the table «BANDA DE VALOR» | Value band code: 3 digits from 300, plus axis (E) or margin (M); one per street code, a new code when the band changes area | Manual, p. 119; p. 85, rules 18–19 |
| `Frente`, `Fondo`, `Área`, `Val m2` | Base lot and unit value of land | Decree 386; Manual, p. 119 |

Rules that follow, verified in the lab tables:
1. **A `COD` alone identifies nothing.** Areas run 001–999 and bands start at 300, so from 300 up
   the same number can be an area and a band (allowed by the Manual, p. 119): in 224 cases it is,
   in the same municipality. Always key
   by municipality (cadastral code, Reglamento art. 28) + table (area or band) + zone + `COD`.
2. **One area can span several zones**: it is listed once per zone with the same `COD` (834 cases
   in the state). A block is keyed by municipality + zone + block: block numbers repeat in every
   zone (in the Decree, block 370 of Toluca is listed in 14 zones).
3. **Compare codes as 3-digit text** (`085`, not `85`); a page number of the PDF is not a code.
4. A block can belong to an area **and** front a band; a parcel on that band uses the band value
   (Manual, p. 119). Check both tables before comparing a value.
5. **Files shared by an institution** (cartography, extracts) stay outside the repository, in the
   maintainer's local data folder. Their field mapping to the Decree is kept there too
   (`~/dev/datos/igecem-2027/CORRESPONDENCIAS.md`); read it before working with those files.
   No field name, key or value of them is written here (CLAUDE.md rule 1).

## Done when
- Each record keeps its source page and the PDF sha256; the V1–V5 layers concerned pass; Python
  tests pass.

## Hands off to
Mateo (anything that becomes a value), Regina (validity dates), Arturo (database structure).

## Call the superagent instead when
The maintainer asks for it, or an extraction over many municipalities would run for a long time.
