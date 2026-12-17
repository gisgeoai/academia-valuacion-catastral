# Map data, 2027 edition

Public geography only: no cadastral keys, parcels or owner data.

| File | What | Built by | Sources and license |
| --- | --- | --- | --- |
| `state_map.json` | Municipal outlines of the home-page map and what each municipality publishes | `data-pipeline/build_state_map.py` | INEGI, Marco Geoestadístico 2024 (terms of free use, transformation stated in the file); Decreto 386 |
| `pilot_places.json` | Pilot «Estima tu terreno»: each municipality's extent (lon/lat) and places to centre the map | `data-pipeline/build_pilot_places.py` | INEGI, Marco Geoestadístico 2024, layers 15mun, 15l and 15lpr (terms of free use); **© OpenStreetMap contributors, ODbL 1.0** for the places with `kind: "colonia"` |

The places from OpenStreetMap are a derived database under the
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/): whoever reuses them keeps
the attribution «© OpenStreetMap contributors» and shares changes to them under the same license.
That license covers this data only, not the repository's code.
