# Map data, 2027 edition

Public geography only: no cadastral keys of a property, parcels or owner data. Zone and block codes
are the ones Decree 386 publishes for each homogeneous area; no lot number or property key is kept.

| File | What | Built by | Sources and license |
| --- | --- | --- | --- |
| `state_map.json` | Municipal outlines of the home-page map and what each municipality publishes | `data-pipeline/build_state_map.py` | INEGI, Marco Geoestadístico 2024 (terms of free use, transformation stated in the file); Decreto 386 |
| `pilot_places.json` | Pilot «Estima tu terreno»: each municipality's extent (lon/lat) and places to centre the map | `data-pipeline/build_pilot_places.py` | INEGI, Marco Geoestadístico 2024, layers 15mun, 15l and 15lpr (terms of free use); **© OpenStreetMap contributors, ODbL 1.0** for the places with `kind: "colonia"` |
| `blocks/<code>.json` | Pilot «Estima tu terreno»: the blocks of each municipality (zone, block, rings) and the lines of the streets with a value band in Decree 386, named as the decree prints them. Coordinates are integers of 0.00001° (first point, then steps), simplified to about 0.5 m | `data-pipeline/build_pilot_blocks.py` | IGECEM, Atlas Cibernético del Estado de México, public WFS (`acvisor.edomex.gob.mx/geoserver/Atlas/ows`), layers «Manzanas 2025» (`Atlas:manzanas2025`) and «Red Vial 2024» (`Atlas:igecemRedvialMun2024Cg`); GetCapabilities declares `Fees: NONE`, `AccessConstraints: NONE` (read 17 Dec 2026). Only `mun`, `zona`, `manz`, `tipo_vial`, `nombre` and the geometry are read; no parcel layer is touched |

The places from OpenStreetMap are a derived database under the
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/): whoever reuses them keeps
the attribution «© OpenStreetMap contributors» and shares changes to them under the same license.
That license covers this data only, not the repository's code.

The blocks and streets only **propose** where a drawing falls and which street it faces; the reader
confirms them and the engine takes the value from the decree tables (docs/reglas-valuacion.md 3.6).
The raw downloads, one GeoJSON per municipality, and their sha256 stay outside the repository
(`~/dev/datos/igecem-atlas-2025/`, with the download script and the GetCapabilities response).
Coverage, 17 Dec 2026: 97.8 % of the 183,281 blocks of the 2027 decree have a geometry, and 99.5 % of
the 180,192 blocks kept from the layer appear in the decree (2 dropped for a malformed code, such as 4O9). 894 of the 1,844 band streets (zone, street) found a line of «Red Vial 2024» by name within 40 m of their blocks; the rest are still offered by name, without a line to propose them.
