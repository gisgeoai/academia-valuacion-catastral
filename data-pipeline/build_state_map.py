"""Build the State of Mexico map of the home page: municipal outlines and what each one publishes.

Writes data/map/2027/state_map.json, which the site draws at build time. Two sources, kept apart:

- Outlines: INEGI, Marco Geoestadistico 2024, layer 15mun (state 15, 125 municipalities),
  in Lambert Conformal Conic over ITRF2008 (EPSG:6372). The shapefile is not versioned; its zip and
  sha256 live next to the other sources in ~/dev/datos/fuentes-inegi/mg2024/. The outlines are
  transformed for the web, and the file says so, as INEGI's terms of free use require: each ring is
  simplified (Douglas-Peucker), scaled to the SVG viewBox and rounded to 0.1 px.
- Summary per municipality: counts and the lowest and highest unit value of land published in
  Decree 386 (2027), read from data/land_values/2027/, each figure with its page and line. Selecting
  the minimum and maximum of published values is not a valuation: no figure is computed.

Standard library only. Usage (from the repository root):

    python3 -I data-pipeline/build_state_map.py --source ~/dev/datos/fuentes-inegi/mg2024/extraido/conjunto_de_datos/15mun
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import struct
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "data" / "map" / "2027" / "state_map.json"
CATALOG = ROOT / "data" / "catalogs" / "2027" / "municipalities.csv"
LAND_VALUES = ROOT / "data" / "land_values" / "2027"

SOURCE_ZIP_SHA256 = "11d7f9bd0c6de7af6777c6244d786689e97b70b191bbbe0606ed8b0f78d765a9"
SOURCE_URL = (
    "https://www.inegi.org.mx/contenidos/productos/prod_serv/contenidos/espanol/bvinegi/productos/"
    "geografia/marcogeo/794551132173/15_mexico.zip"
)
STATE_CODE = "15"
VIEW_WIDTH = 640
TOLERANCE_M = 200  # about 0.6 px at this width: below what the eye can see
MIN_RING_POINTS = 4


# --- shapefile (polygon, type 5) and dBase reading -----------------------------------------------


def read_dbf(path: Path, encoding: str = "latin-1") -> list[dict[str, str]]:
    data = path.read_bytes()
    count, header_len, record_len = struct.unpack("<IHH", data[4:12])
    fields: list[tuple[str, int]] = []
    pos = 32
    while data[pos] != 0x0D:
        name = data[pos : pos + 11].split(b"\0")[0].decode("ascii")
        fields.append((name, data[pos + 16]))
        pos += 32
    rows = []
    for i in range(count):
        start = header_len + i * record_len + 1  # skip the deletion flag
        row, offset = {}, start
        for name, length in fields:
            row[name] = data[offset : offset + length].decode(encoding).strip()
            offset += length
        rows.append(row)
    return rows


def read_polygons(path: Path) -> list[list[list[tuple[float, float]]]]:
    """Each record as its list of rings; each ring as (x, y) points in metres."""
    data = path.read_bytes()
    if struct.unpack("<i", data[32:36])[0] != 5:
        raise ValueError(f"{path}: not a polygon shapefile")
    records, pos = [], 100
    while pos < len(data):
        content_len = struct.unpack(">i", data[pos + 4 : pos + 8])[0] * 2
        rec = data[pos + 8 : pos + 8 + content_len]
        num_parts, num_points = struct.unpack("<ii", rec[36:44])
        parts = list(struct.unpack(f"<{num_parts}i", rec[44 : 44 + 4 * num_parts]))
        start = 44 + 4 * num_parts
        pts = [struct.unpack("<2d", rec[start + 16 * i : start + 16 * i + 16]) for i in range(num_points)]
        bounds = parts + [num_points]
        records.append([pts[bounds[k] : bounds[k + 1]] for k in range(num_parts)])
        pos += 8 + content_len
    return records


# --- geometry for drawing -------------------------------------------------------------------------


def _segment_distance(p, a, b) -> float:
    (px, py), (ax, ay), (bx, by) = p, a, b
    dx, dy = bx - ax, by - ay
    if dx == 0 and dy == 0:
        return ((px - ax) ** 2 + (py - ay) ** 2) ** 0.5
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return ((px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2) ** 0.5


def simplify(points: list[tuple[float, float]], tolerance: float) -> list[tuple[float, float]]:
    """Douglas-Peucker, iterative. Keeps the first and last point."""
    if len(points) < 3:
        return list(points)
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        i, j = stack.pop()
        far, far_d = -1, tolerance
        for k in range(i + 1, j):
            d = _segment_distance(points[k], points[i], points[j])
            if d > far_d:
                far, far_d = k, d
        if far != -1:
            keep[far] = True
            stack.extend([(i, far), (far, j)])
    return [p for p, k in zip(points, keep) if k]


def svg_path(rings, origin: tuple[float, float], top: float, scale: float) -> str:
    parts = []
    for ring in rings:
        pts = simplify(ring, TOLERANCE_M)
        if len(pts) < MIN_RING_POINTS:
            continue
        coords = [(round((x - origin[0]) * scale, 1), round((top - y) * scale, 1)) for x, y in pts[:-1]]
        parts.append("M" + "L".join(f"{x:g},{y:g}" for x, y in coords) + "Z")
    return "".join(parts)


# --- published summary ----------------------------------------------------------------------------


def _extreme(rows: list[dict[str, str]], highest: bool) -> dict[str, object]:
    pick = max if highest else min
    row = pick(rows, key=lambda r: (Decimal(r["value_per_m2"]), -int(r["source_page"]), -int(r["source_line"])))
    return {
        "value_per_m2": row["value_per_m2"],
        "source": {"page": int(row["source_page"]), "line": int(row["source_line"])},
    }


def published_summary(cadastral_code: str) -> dict[str, object]:
    folders = sorted(LAND_VALUES.glob(f"{cadastral_code}-*"))
    if len(folders) != 1:
        raise ValueError(f"expected one land-value folder for {cadastral_code}, found {len(folders)}")
    with (folders[0] / "homogeneous_areas.csv").open(encoding="utf-8", newline="") as f:
        areas = list(csv.DictReader(f))
    with (folders[0] / "value_bands.csv").open(encoding="utf-8", newline="") as f:
        bands = list(csv.DictReader(f))
    records = areas + bands
    return {
        "homogeneous_areas": len(areas),
        "value_bands": len(bands),
        "lowest": _extreme(records, highest=False),
        "highest": _extreme(records, highest=True),
    }


# --- the file -------------------------------------------------------------------------------------


def build(source: Path) -> dict[str, object]:
    with CATALOG.open(encoding="utf-8", newline="") as f:
        by_inegi = {r["inegi_code"]: r for r in csv.DictReader(f) if r["inegi_state_code"] == STATE_CODE}
    rows = read_dbf(source.with_suffix(".dbf"))
    shapes = read_polygons(source.with_suffix(".shp"))
    if len(rows) != len(shapes) or len(rows) != len(by_inegi):
        raise ValueError(f"{len(rows)} records, {len(shapes)} shapes, {len(by_inegi)} catalog municipalities")

    xs = [x for rings in shapes for ring in rings for x, _ in ring]
    ys = [y for rings in shapes for ring in rings for _, y in ring]
    scale = VIEW_WIDTH / (max(xs) - min(xs))
    height = round((max(ys) - min(ys)) * scale, 1)

    municipalities = []
    for row, rings in zip(rows, shapes):
        if row["CVE_ENT"] != STATE_CODE:
            raise ValueError(f"record of state {row['CVE_ENT']}")
        cat = by_inegi.pop(row["CVE_MUN"])
        municipalities.append(
            {
                "cadastral_code": cat["cadastral_code"],
                "inegi_code": row["CVE_MUN"],
                "name": row["NOMGEO"],
                "path": svg_path(rings, (min(xs), 0), max(ys), scale),
                "published": published_summary(cat["cadastral_code"]),
            }
        )
    if by_inegi:
        raise ValueError(f"catalog municipalities without outline: {sorted(by_inegi)}")
    municipalities.sort(key=lambda m: m["cadastral_code"])

    return {
        "schema_version": 1,
        "view_box": [0, 0, VIEW_WIDTH, height],
        "outline_source": {
            "credit": "Fuente: INEGI, Marco Geoestadístico 2024",
            "product": "Marco Geoestadístico 2024, versión por AGEE, capa 15mun",
            "url": SOURCE_URL,
            "zip_sha256": SOURCE_ZIP_SHA256,
            "coverage": "2023-08-31 a 2024-08-31",
            "transformation": (
                f"Contornos simplificados (Douglas-Peucker, tolerancia {TOLERANCE_M} m), escalados a "
                f"{VIEW_WIDTH} px de ancho y redondeados a 0.1 px por la Academia; no es un producto de INEGI."
            ),
            "not_official_boundaries": (
                "INEGI: estas delimitaciones sirven para referenciar información estadística y en ningún "
                "caso deben asumirse como fuente oficial de la división político-administrativa."
            ),
        },
        "values_source": {
            "credit": "Decreto 386, Tablas de valores unitarios de suelo y construcciones 2027",
            "published": "Gaceta del Gobierno del Estado de México, 2-dic-2026",
            "folder": "data/land_values/2027",
        },
        "generated_by": "data-pipeline/build_state_map.py",
        "municipalities": municipalities,
    }


def render(doc: dict[str, object]) -> str:
    return json.dumps(doc, ensure_ascii=False, indent=1) + "\n"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--source", required=True, type=Path, help="path of 15mun, without extension")
    parser.add_argument("--zip", type=Path, help="the downloaded 15_mexico.zip, to check its sha256")
    args = parser.parse_args()
    if args.zip is not None:
        digest = hashlib.sha256(args.zip.read_bytes()).hexdigest()
        if digest != SOURCE_ZIP_SHA256:
            raise SystemExit(f"{args.zip}: sha256 {digest} is not the recorded one")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(render(build(args.source.expanduser())), encoding="utf-8")
    print(f"wrote {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
