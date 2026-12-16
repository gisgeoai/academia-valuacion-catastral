"""Build the State of Mexico map of the home page: municipal outlines and what each one publishes.

Writes data/map/2027/state_map.json, which the site draws at build time. Three sources, kept apart:

- Outlines: INEGI, Marco Geoestadistico 2024, layer 15mun (state 15, 125 municipalities),
  in Lambert Conformal Conic over ITRF2008 (EPSG:6372). The shapefile is not versioned; its zip and
  sha256 live next to the other sources in ~/dev/datos/fuentes-inegi/mg2024/. The outlines are
  transformed for the web, and the file says so, as INEGI's terms of free use require: each ring is
  simplified (Douglas-Peucker), scaled to the SVG viewBox and rounded to 0.1 px.
- Neighbouring states: INEGI, Marco Geoestadistico 2024, version integrada, layer 00ent (same CRS,
  EPSG:6372). Only the eight states that touch the State of Mexico, clipped to the frame of the map
  (the state plus a margin) and simplified the same way, with their name and INEGI's abbreviation.
  They are context, never clickable, and nothing is published about them.
- Summary per municipality: counts and the lowest and highest unit value of land published in
  Decree 386 (2027), read from data/land_values/2027/, each figure with its page and line. Selecting
  the minimum and maximum of published values is not a valuation: no figure is computed.

Standard library only. Usage (from the repository root):

    python3 -I data-pipeline/build_state_map.py \
        --source ~/dev/datos/fuentes-inegi/mg2024/extraido/conjunto_de_datos/15mun \
        --states ~/dev/datos/fuentes-inegi/mg2024/extraido_nacional/conjunto_de_datos/00ent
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
STATES_ZIP_SHA256 = "6f0101fade017742934e008da93d6464621ddf2547c5d9e59d60da7607a58419"
STATES_URL = (
    "https://www.inegi.org.mx/contenidos/productos/prod_serv/contenidos/espanol/bvinegi/productos/"
    "geografia/marcogeo/794551132173/mg_2024_integrado.zip"
)
STATE_CODE = "15"
VIEW_WIDTH = 640
MARGIN_M = 6000  # frame around the state: room for the neighbours' names without shrinking the state much
# The eight states that touch the State of Mexico: the name a reader knows (INEGI's NOMGEO may be
# longer, e.g. «Michoacán de Ocampo») and INEGI's abbreviation for narrow screens.
NEIGHBOURS = {
    "09": ("Ciudad de México", "CDMX"),
    "12": ("Guerrero", "Gro."),
    "13": ("Hidalgo", "Hgo."),
    "16": ("Michoacán", "Mich."),
    "17": ("Morelos", "Mor."),
    "21": ("Puebla", "Pue."),
    "22": ("Querétaro", "Qro."),
    "29": ("Tlaxcala", "Tlax."),
}
LABEL_GRID_M = 1000
LABEL_PAD = 8  # SVG units between a name and the edge of the map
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


def clip_ring(ring, box) -> list[tuple[float, float]]:
    """Sutherland-Hodgman: the part of a ring inside an axis-aligned box (xmin, ymin, xmax, ymax).
    Pieces that leave and come back stay one ring joined along the box edge, which is drawn at the
    edge of the map and so cannot be seen."""
    xmin, ymin, xmax, ymax = box
    edges = [
        (lambda p: p[0] >= xmin, lambda a, b: (xmin, a[1] + (b[1] - a[1]) * (xmin - a[0]) / (b[0] - a[0]))),
        (lambda p: p[0] <= xmax, lambda a, b: (xmax, a[1] + (b[1] - a[1]) * (xmax - a[0]) / (b[0] - a[0]))),
        (lambda p: p[1] >= ymin, lambda a, b: (a[0] + (b[0] - a[0]) * (ymin - a[1]) / (b[1] - a[1]), ymin)),
        (lambda p: p[1] <= ymax, lambda a, b: (a[0] + (b[0] - a[0]) * (ymax - a[1]) / (b[1] - a[1]), ymax)),
    ]
    pts = list(ring[:-1]) if ring and ring[0] == ring[-1] else list(ring)
    for inside, cut in edges:
        if not pts:
            break
        out = []
        for i, cur in enumerate(pts):
            prev = pts[i - 1]
            if inside(cur):
                if not inside(prev):
                    out.append(cut(prev, cur))
                out.append(cur)
            elif inside(prev):
                out.append(cut(prev, cur))
        pts = out
    return pts + pts[:1] if pts else []


def _inside(point, rings) -> bool:
    """Even-odd rule over every ring, so holes count."""
    x, y = point
    hit = False
    for ring in rings:
        for (ax, ay), (bx, by) in zip(ring, ring[1:]):
            if (ay > y) != (by > y) and x < ax + (bx - ax) * (y - ay) / (by - ay):
                hit = not hit
    return hit


def label_point(rings, box, step: float = LABEL_GRID_M) -> tuple[float, float]:
    """The point of the clipped area farthest from its edges and from the frame, on a regular grid:
    where a name has the most room. Deterministic, so the map does not move between builds."""
    xmin, ymin, xmax, ymax = box
    segments = [(a, b) for ring in rings for a, b in zip(ring, ring[1:])]
    best, best_d = None, -1.0
    y = ymin + step / 2
    while y < ymax:
        x = xmin + step / 2
        while x < xmax:
            if _inside((x, y), rings):
                d = min(_segment_distance((x, y), a, b) for a, b in segments)
                d = min(d, x - xmin, xmax - x, y - ymin, ymax - y)
                if d > best_d:
                    best, best_d = (x, y), d
            x += step
        y += step
    if best is None:
        raise ValueError("no room for a label")
    return best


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


def state_label(states: Path, box, origin, top, scale) -> list[float]:
    """Where «Estado de México» goes: the point of the state with the most room (outline from 00ent)."""
    rows = read_dbf(states.with_suffix(".dbf"))
    shapes = read_polygons(states.with_suffix(".shp"))
    rings = next(r for row, r in zip(rows, shapes) if row["CVE_ENT"] == STATE_CODE)
    rings = [simplify(r, TOLERANCE_M) for r in rings]
    lx, ly = label_point(rings, box)
    return [round((lx - origin[0]) * scale, 1), round((top - ly) * scale, 1)]


def neighbours(states: Path, box, origin, top, scale) -> list[dict[str, object]]:
    rows = read_dbf(states.with_suffix(".dbf"))
    shapes = read_polygons(states.with_suffix(".shp"))
    found = []
    for row, rings in zip(rows, shapes):
        code = row["CVE_ENT"]
        if code not in NEIGHBOURS:
            continue
        clipped = [c for c in (clip_ring(simplify(r, TOLERANCE_M), box) for r in rings) if len(c) > MIN_RING_POINTS]
        if not clipped:
            raise ValueError(f"state {code} does not reach the frame")
        name, short = NEIGHBOURS[code]
        lx, ly = label_point(clipped, box)
        x = round((lx - origin[0]) * scale, 1)
        # Near a side the name grows inward, so it is never cut by the edge of the map.
        anchor = "end" if x > 0.85 * VIEW_WIDTH else "start" if x < 0.15 * VIEW_WIDTH else "middle"
        x = {"end": VIEW_WIDTH - LABEL_PAD, "start": LABEL_PAD}.get(anchor, x)
        found.append(
            {
                "inegi_code": code,
                "name": name,
                "official_name": row["NOMGEO"],
                "short_name": short,
                "path": svg_path(clipped, origin, top, scale),
                "label": [x, round((top - ly) * scale, 1)],
                "anchor": anchor,
            }
        )
        if code == STATE_CODE:
            continue
    if sorted(x["inegi_code"] for x in found) != sorted(NEIGHBOURS):
        raise ValueError(f"neighbours found: {[x['inegi_code'] for x in found]}")
    return sorted(found, key=lambda x: x["inegi_code"])


def build(source: Path, states: Path) -> dict[str, object]:
    with CATALOG.open(encoding="utf-8", newline="") as f:
        by_inegi = {r["inegi_code"]: r for r in csv.DictReader(f) if r["inegi_state_code"] == STATE_CODE}
    rows = read_dbf(source.with_suffix(".dbf"))
    shapes = read_polygons(source.with_suffix(".shp"))
    if len(rows) != len(shapes) or len(rows) != len(by_inegi):
        raise ValueError(f"{len(rows)} records, {len(shapes)} shapes, {len(by_inegi)} catalog municipalities")

    xs = [x for rings in shapes for ring in rings for x, _ in ring]
    ys = [y for rings in shapes for ring in rings for _, y in ring]
    box = (min(xs) - MARGIN_M, min(ys) - MARGIN_M, max(xs) + MARGIN_M, max(ys) + MARGIN_M)
    origin, top = (box[0], 0), box[3]
    scale = VIEW_WIDTH / (box[2] - box[0])
    height = round((box[3] - box[1]) * scale, 1)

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
                "path": svg_path(rings, origin, top, scale),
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
        "neighbours_source": {
            "product": "Marco Geoestadístico 2024, versión integrada, capa 00ent",
            "url": STATES_URL,
            "zip_sha256": STATES_ZIP_SHA256,
            "transformation": (
                f"Contornos de los ocho estados colindantes recortados al marco del mapa (el estado más "
                f"{MARGIN_M // 1000} km), simplificados igual que los municipios; no es un producto de INEGI."
            ),
        },
        "neighbours": neighbours(states, box, origin, top, scale),
        "state_label": state_label(states, box, origin, top, scale),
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
    parser.add_argument("--states", required=True, type=Path, help="path of 00ent, without extension")
    parser.add_argument("--zip", type=Path, help="the downloaded 15_mexico.zip, to check its sha256")
    args = parser.parse_args()
    if args.zip is not None:
        digest = hashlib.sha256(args.zip.read_bytes()).hexdigest()
        if digest != SOURCE_ZIP_SHA256:
            raise SystemExit(f"{args.zip}: sha256 {digest} is not the recorded one")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(render(build(args.source.expanduser(), args.states.expanduser())), encoding="utf-8")
    print(f"wrote {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
