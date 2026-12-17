"""Build the blocks and the band streets of the pilot «Estima tu terreno», one file per municipality.

Writes data/map/2027/blocks/<cadastral code>.json, coordinates as integers of 0.00001 degree (the
first point of each ring or line, then the steps between points; see `encode`):
- manzanas: every cadastral block of the municipality, with its zone and block code and its rings in
  lon/lat (5 decimals, about 1 m; simplified to about 0.5 m), from IGECEM, Atlas Cibernético del Estado de México, public WFS
  layer «Manzanas 2025» (Atlas:manzanas2025).
- calles: the lines of the streets that carry a value band in Decree 386, named as the decree prints
  them. A line of IGECEM «Red Vial 2024» (Atlas:igecemRedvialMun2024Cg) is kept for a band when its
  name matches the band's street (street type removed, accents and case ignored; the decree's name may
  be printed truncated, so it may be a prefix) and it runs within 40 m of one of the band's blocks.

The page uses them to propose the block and the street of the main access of a drawing; the reader
confirms both and the engine locates the VUS (docs/reglas-valuacion.md sections 3.1, 3.2 and 3.6).
Prints, per municipality and in total, how many band streets of the decree found their line.

    .venv/bin/python -I data-pipeline/build_pilot_blocks.py --atlas ~/dev/datos/igecem-atlas-2025
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import re
import unicodedata
from pathlib import Path

from shapely import STRtree
from shapely.geometry import LineString, Polygon
from shapely.ops import transform, unary_union

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "data" / "map" / "2027" / "blocks"
LAND_VALUES = ROOT / "data" / "land_values" / "2027"
NEAR_M = 40.0
DROPPED: list[str] = []
TIPOS = (
    "AVENIDA", "AV", "AVE", "CALLE", "C", "CARRETERA", "CARRET", "CARR", "BOULEVARD", "BOULEV", "BLVD",
    "PASEO", "CAMINO", "PLAZA", "CIRCUITO", "CIRCUIT", "AUTOPISTA", "AUTOPIS", "CALZADA", "CALZ",
    "CERRADA", "CDA", "VIALIDAD", "VIALIDA", "LIBRAMIENTO", "LIBRAMI", "PRIVADA", "PRIV", "ANDADOR",
    "JARDIN", "SUPERCARRETERA", "SUPERCA", "CALLEJON", "CALLEJO", "PROLONGACION", "PROLONG", "PROL",
    "PASAJE", "FERROCARRIL", "FERROCA", "RETORNO", "AMPLIACION", "EJE", "CIRCUNVALACION",
)


def normalize(text: str) -> str:
    """Upper case, no accents, only letters, digits and single spaces."""
    plain = unicodedata.normalize("NFKD", text)
    plain = "".join(c for c in plain if not unicodedata.combining(c)).upper()
    return " ".join(re.sub(r"[^A-Z0-9 ]", " ", plain).split())


def street_key(name: str) -> str:
    """The name without its leading street type (AVENIDA, CALLE, BLVD., ...)."""
    words = normalize(name).split()
    while len(words) > 1 and any(words[0] == t or (len(words[0]) >= 4 and t.startswith(words[0])) for t in TIPOS):
        words = words[1:]
    return " ".join(words)


def same_street(decree_key: str, road_key: str) -> bool:
    """Equal; or the decree's name printed truncated (a prefix of at least 6 letters); or a road named
    by the end of the decree's name, of two words or more (CUAUTITLAN MELCHOR OCAMPO, a road out of
    town, beside a street MELCHOR OCAMPO). The caller also requires the road to run by the band's blocks."""
    if not decree_key or not road_key:
        return False
    if decree_key == road_key or (len(decree_key) >= 6 and road_key.startswith(decree_key)):
        return True
    return len(road_key.split()) >= 2 and decree_key.endswith(" " + road_key)


def simplify(points: list[list[float]], tol: float) -> list[list[float]]:
    """Douglas-Peucker on lon/lat (tolerance in degrees), keeping the ends."""
    if len(points) < 3:
        return points
    (x0, y0), (x1, y1) = points[0], points[-1]
    dx, dy = x1 - x0, y1 - y0
    norm = math.hypot(dx, dy)
    best, index = -1.0, 0
    for i in range(1, len(points) - 1):
        px, py = points[i]
        d = math.hypot(px - x0, py - y0) if norm == 0 else abs(dy * px - dx * py + x1 * y0 - y1 * x0) / norm
        if d > best:
            best, index = d, i
    if best <= tol:
        return [points[0], points[-1]]
    return simplify(points[: index + 1], tol)[:-1] + simplify(points[index:], tol)


def rings_of(geometry: dict) -> list[list[list[float]]]:
    polys = geometry["coordinates"] if geometry["type"] == "MultiPolygon" else [geometry["coordinates"]]
    out = []
    for poly in polys:
        for ring in poly:
            r = [[round(x, 5), round(y, 5)] for x, y in simplify([list(p[:2]) for p in ring], 5e-6)]
            if len(r) >= 4:
                out.append(r)
    return out


def lines_of(geometry: dict) -> list[list[list[float]]]:
    lines = geometry["coordinates"] if geometry["type"] == "MultiLineString" else [geometry["coordinates"]]
    return [[[round(x, 5), round(y, 5)] for x, y in simplify([list(p[:2]) for p in line], 5e-6)] for line in lines]


def encode(points: list[list[float]]) -> list[int]:
    """A ring or line as integers of 0.00001 degree: the first point, then the steps between points."""
    out: list[int] = []
    px = py = 0
    for x, y in points:
        ix, iy = round(x * 1e5), round(y * 1e5)
        out += [ix - px, iy - py]
        px, py = ix, iy
    return out


def projector(lat0: float):
    """Lon/lat to metres in a local plane: enough to compare distances of tens of metres."""
    kx, ky = 111_320 * math.cos(math.radians(lat0)), 110_574.0
    return lambda x, y, z=None: (x * kx, y * ky)


def bbox(coords) -> tuple[float, float, float, float]:
    xs = [p[0] for c in coords for p in c]
    ys = [p[1] for c in coords for p in c]
    return min(xs), min(ys), max(xs), max(ys)


def folders() -> dict[str, Path]:
    return {p.name[:3]: p for p in LAND_VALUES.iterdir() if p.is_dir() and re.match(r"^\d{3}-", p.name)}


def decree_blocks(folder: Path) -> set[tuple[str, str]]:
    with (folder / "homogeneous_areas.csv").open(encoding="utf-8", newline="") as fh:
        return {(r["zone"], m) for r in csv.DictReader(fh) for m in r["blocks"].split("|") if m}


def build_one(code: str, atlas: Path, folder: Path) -> tuple[dict, int, int]:
    blocks_doc = json.loads((atlas / "manzanas2025" / f"{code}.geojson").read_text(encoding="utf-8"))
    manzanas = {}
    for f in blocks_doc["features"]:
        p, g = f["properties"], f["geometry"]
        if g is None or not p.get("zona") or not p.get("manz"):
            continue
        # A code with a letter (e.g. 4O9 for 409) is a capture error of the layer: dropped, not guessed.
        if not re.fullmatch(r"\d{2}", p["zona"]) or not re.fullmatch(r"\d{3}", p["manz"]):
            DROPPED.append(f"{code}:{p['zona']}:{p['manz']}")
            continue
        rings = rings_of(g)
        if rings:
            manzanas.setdefault((p["zona"], p["manz"]), []).extend(rings)
    roads_path = atlas / "redvial2024" / f"{code}.geojson"
    roads = []
    if roads_path.exists():
        for f in json.loads(roads_path.read_text(encoding="utf-8"))["features"]:
            p, g = f["properties"], f["geometry"]
            if g is None or not p.get("nombre"):
                continue
            key = street_key(f"{p.get('tipo_vial') or ''} {p['nombre']}")
            for line in lines_of(g):
                if len(line) >= 2:
                    roads.append((key, line, bbox([line])))
    with (folder / "value_bands.csv").open(encoding="utf-8", newline="") as fh:
        bands = [r for r in csv.DictReader(fh) if r["value_per_m2"]]
    # One entry per (zone, street) of the decree, with the blocks its bands cover.
    streets: dict[tuple[str, str], set[str]] = {}
    for b in bands:
        streets.setdefault((b["zone"], b["street_name"]), set()).update(m for m in b["blocks"].split("|") if m)
    lat0 = sum(r[0][0][1] for r in manzanas.values()) / max(1, len(manzanas))
    to_m = projector(lat0)
    road_geoms = [transform(to_m, LineString(line)) for _, line, _ in roads]
    tree = STRtree(road_geoms)
    lines_by_street: dict[str, list] = {}
    found = 0
    for (zone, street), blocks in sorted(streets.items()):
        key = street_key(street)
        polys = [Polygon(r) for m in blocks for r in manzanas.get((zone, m), []) if len(r) >= 4]
        if not polys:
            continue
        area = transform(to_m, unary_union([p.buffer(0) for p in polys]))
        idx = tree.query(area, predicate="dwithin", distance=NEAR_M)
        kept = [roads[i][1] for i in idx if same_street(key, roads[i][0])]
        if kept:
            found += 1
            lines_by_street.setdefault(street, []).extend(kept)
    doc = {
        "manzanas": [{"z": z, "m": m, "r": [encode(r) for r in rs]} for (z, m), rs in sorted(manzanas.items())],
        "calles": [{"c": c, "l": [encode(l) for l in ls]} for c, ls in sorted(lines_by_street.items())],
    }
    return doc, found, len(streets)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--atlas", required=True, type=Path, help="folder with manzanas2025/ and redvial2024/")
    parser.add_argument("--only", help="one cadastral code, for a quick run")
    args = parser.parse_args()
    OUTPUT.mkdir(parents=True, exist_ok=True)
    total_found = total = blocks = 0
    in_decree = decree_total = 0
    report = []
    for code, folder in sorted(folders().items()):
        if args.only and code != args.only:
            continue
        doc, found, n = build_one(code, args.atlas, folder)
        (OUTPUT / f"{code}.json").write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
        total_found, total, blocks = total_found + found, total + n, blocks + len(doc["manzanas"])
        decree = decree_blocks(folder)
        in_decree += len(decree & {(b["z"], b["m"]) for b in doc["manzanas"]})
        decree_total += len(decree)
        report.append((code, len(doc["manzanas"]), found, n))
    for code, nb, f, n in report:
        print(f"{code}: {nb} blocks, band streets with a line {f}/{n}")
    pct = 100 * total_found / total if total else 0
    if DROPPED:
        print(f"Blocks dropped for a malformed zone or block code: {len(DROPPED)} ({', '.join(DROPPED[:10])})")
    if decree_total:
        print(f"Decree 2027 blocks with a geometry: {in_decree}/{decree_total} ({100 * in_decree / decree_total:.1f} %)")
    print(f"TOTAL: {blocks} blocks; band streets (zone, street) with a line: {total_found}/{total} ({pct:.1f} %)")


if __name__ == "__main__":
    main()
