"""Build the places of the pilot «Estima tu terreno»: each municipality's extent and its neighbourhoods.

Writes data/map/2027/pilot_places.json, which the pilot page reads at build time:

- Extent: the bounding box of each municipality in longitude and latitude (WGS84), from INEGI,
  Marco Geoestadistico 2024, layer 15mun (EPSG:6372), transformed with PROJ and widened outward to
  4 decimals, so the map never lets the reader leave the municipality.
- Places, to centre the map before drawing (one point each, 5 decimals, about 1 m):
  - OpenStreetMap neighbourhoods (place=suburb, neighbourhood or quarter), from one Overpass
    download kept outside the repository with its sha256. ODbL: © OpenStreetMap contributors.
  - INEGI localities: urban and rural polygons (15l, a point inside each) and rural point
    localities (15lpr). Terms of free use of INEGI.
  A place is assigned to the municipality whose 15mun polygon contains its point. Within a
  municipality, a name that repeats (case and accents ignored) is kept once, OpenStreetMap first.

No cadastral data: names and points of public geography only. Needs DuckDB with its spatial
extension (data-pipeline/requirements.txt). Usage (from the repository root):

    .venv/bin/python -I data-pipeline/build_pilot_places.py \\
        --inegi ~/dev/datos/fuentes-inegi/mg2024/extraido/conjunto_de_datos \\
        --osm ~/dev/datos/osm/colonias-edomex/colonias-20261217.json
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import math
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "data" / "map" / "2027" / "pilot_places.json"
CATALOG = ROOT / "data" / "catalogs" / "2027" / "municipalities.csv"
OSM_SHA256 = "aacce3693713299ce30359f0aa7d227d9675cf7583eca582c9e194300d45d91f"
OSM_TIMESTAMP = "2026-12-17T21:12:49Z"
INEGI_ZIP_SHA256 = "11d7f9bd0c6de7af6777c6244d786689e97b70b191bbbe0606ed8b0f78d765a9"
KINDS = ("colonia", "localidad")


def normalize(name: str) -> str:
    """A name for comparison: no accents, lower case, single spaces."""
    plain = unicodedata.normalize("NFKD", name)
    plain = "".join(c for c in plain if not unicodedata.combining(c))
    return " ".join(plain.lower().split())


def widen(box: tuple[float, float, float, float]) -> list[float]:
    """Round a lon/lat box outward to 4 decimals, so it still contains the whole municipality."""
    west, south, east, north = box
    return [
        math.floor(west * 10_000) / 10_000,
        math.floor(south * 10_000) / 10_000,
        math.ceil(east * 10_000) / 10_000,
        math.ceil(north * 10_000) / 10_000,
    ]


def dedupe(places: list[dict[str, object]]) -> list[dict[str, object]]:
    """Keep the first place of each name (callers put OpenStreetMap first), sorted by name."""
    seen: set[str] = set()
    kept = []
    for place in places:
        key = normalize(str(place["name"]))
        if key and key not in seen:
            seen.add(key)
            kept.append(place)
    return sorted(kept, key=lambda p: (normalize(str(p["name"])), str(p["name"])))


def catalog() -> dict[str, dict[str, str]]:
    with CATALOG.open(encoding="utf-8", newline="") as f:
        return {row["inegi_code"]: row for row in csv.DictReader(f)}


def build(inegi: Path, osm: Path) -> dict[str, object]:
    import duckdb  # imported here so the tests of the helpers run without it

    digest = hashlib.sha256(osm.read_bytes()).hexdigest()
    if digest != OSM_SHA256:
        raise SystemExit(f"{osm}: sha256 {digest} is not the recorded one")
    con = duckdb.connect()
    con.execute("INSTALL spatial; LOAD spatial; SET threads=1")
    # The .cpg files of this edition say «ISO 88591», which GDAL does not read: name it here.
    enc = "open_options=['ENCODING=ISO-8859-1']"
    mun = str(inegi / "15mun.shp")
    con.execute(f"CREATE TABLE mun AS SELECT CVE_MUN AS inegi, NOMGEO AS name, geom FROM ST_Read('{mun}', {enc})")
    extents = {
        r[0]: widen((r[1], r[2], r[3], r[4]))
        for r in con.execute(
            "SELECT inegi, ST_XMin(g), ST_YMin(g), ST_XMax(g), ST_YMax(g) FROM "
            "(SELECT inegi, ST_Transform(geom, 'EPSG:6372', 'EPSG:4326', true) AS g FROM mun)"
        ).fetchall()
    }
    elements = json.loads(osm.read_text(encoding="utf-8"))["elements"]
    con.execute("CREATE TABLE osm (name VARCHAR, lon DOUBLE, lat DOUBLE)")
    rows = []
    for e in elements:
        point = e if e["type"] == "node" else e.get("center")
        if point is not None:
            rows.append((e["tags"]["name"].strip(), point["lon"], point["lat"]))
    con.executemany("INSERT INTO osm VALUES (?, ?, ?)", rows)
    places_sql = f"""
        WITH pts AS (
          SELECT 0 AS rank, 'colonia' AS kind, name, ST_Point(lon, lat) AS p FROM osm
          UNION ALL
          SELECT 1, 'localidad', NOMGEO,
                 ST_Transform(ST_PointOnSurface(geom), 'EPSG:6372', 'EPSG:4326', true)
          FROM ST_Read('{inegi / "15l.shp"}', {enc})
          UNION ALL
          SELECT 1, 'localidad', NOMGEO, ST_Transform(geom, 'EPSG:6372', 'EPSG:4326', true)
          FROM ST_Read('{inegi / "15lpr.shp"}', {enc})
        ), placed AS (
          SELECT pts.rank, pts.kind, pts.name, ST_X(pts.p) AS lon, ST_Y(pts.p) AS lat, mun.inegi
          FROM pts JOIN mun
            ON ST_Contains(mun.geom, ST_Transform(pts.p, 'EPSG:4326', 'EPSG:6372', true))
        )
        SELECT inegi, kind, name, round(lon, 5), round(lat, 5) FROM placed
        ORDER BY inegi, rank, name, lon, lat
    """
    by_mun: dict[str, list[dict[str, object]]] = {}
    for inegi_code, kind, name, lon, lat in con.execute(places_sql).fetchall():
        if name and name.strip():
            by_mun.setdefault(inegi_code, []).append({"name": name.strip(), "kind": kind, "lon": lon, "lat": lat})
    municipalities = []
    for inegi_code, row in sorted(catalog().items(), key=lambda kv: kv[1]["cadastral_code"]):
        municipalities.append({
            "cadastral_code": row["cadastral_code"],
            "inegi_code": inegi_code,
            "name": row["name_inegi"],
            "bbox": extents[inegi_code],
            "places": dedupe(by_mun.get(inegi_code, [])),
        })
    return {
        "schema_version": 1,
        "purpose": "Pilot «Estima tu terreno»: extent of each municipality and places to centre the map. Not cadastral data.",
        "sources": {
            "extent_and_localities": {
                "credit": "Fuente: INEGI, Marco Geoestadístico 2024",
                "layers": "15mun (extensión), 15l y 15lpr (localidades)",
                "zip_sha256": INEGI_ZIP_SHA256,
                "transformation": "EPSG:6372 a WGS84 con PROJ; extensión redondeada hacia fuera a 4 decimales; localidades como un punto dentro de su polígono, a 5 decimales. No es un producto de INEGI.",
            },
            "colonias": {
                "credit": "© OpenStreetMap contributors (ODbL)",
                "query": "place=suburb|neighbourhood|quarter con nombre, dentro de ISO3166-2 MX-MEX (Overpass API)",
                "osm_base": OSM_TIMESTAMP,
                "sha256": OSM_SHA256,
                "license": "Open Database License 1.0: https://opendatacommons.org/licenses/odbl/1-0/",
            },
        },
        "generated_by": "data-pipeline/build_pilot_places.py",
        "municipalities": municipalities,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--inegi", required=True, type=Path, help="folder with 15mun, 15l and 15lpr")
    parser.add_argument("--osm", required=True, type=Path, help="the Overpass download")
    args = parser.parse_args()
    doc = build(args.inegi, args.osm)
    OUTPUT.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    total = sum(len(m["places"]) for m in doc["municipalities"])
    print(f"{OUTPUT.relative_to(ROOT)}: {len(doc['municipalities'])} municipalities, {total} places")


if __name__ == "__main__":
    main()
