#!/usr/bin/env python3
"""V5: sample loaded records, crop them from the PDF page images and compare a blind reading.

`sample` and `compare` are pure. `render` writes numbered image sheets that show only the PDF,
never the CSV values, so the reading is independent of the extraction. A reading is evidence for
the check only: it is never loaded as data (see protocolo_validacion.md, layer V5).
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import random
import re
import struct
import subprocess
import sys
import zlib
from decimal import Decimal
from pathlib import Path

from extract_land_values import pdf_page_text

DATA = Path(__file__).resolve().parents[1] / "data" / "land_values" / "2027"
SEED = 20261208
PER_MUNICIPALITY = 3
BOUNDARY_PAGES = {"8", "418", "715"}
DPI = 120
SHEET_HEIGHT = 1400


def load_records(data_dir: Path = DATA) -> list[dict[str, str]]:
    records = []
    for kind, name in (("area", "homogeneous_areas.csv"), ("band", "value_bands.csv")):
        for path in sorted(data_dir.glob(f"*/{name}")):
            with path.open(encoding="utf-8", newline="") as handle:
                records += [{"kind": kind, **row} for row in csv.DictReader(handle)]
    return records


def sample(records, seed=SEED, forced=()):
    """Per municipality: one band, one multi-line area, then random; plus the first match of each rule."""
    rng = random.Random(seed)
    picked = []
    for code in sorted({r["municipality_code"] for r in records}):
        own = [r for r in records if r["municipality_code"] == code]
        chosen = []
        strata = ([r for r in own if r["kind"] == "band"],
                  [r for r in own if r["kind"] == "area" and r["blocks"].count("|") >= 20])
        for stratum in strata:
            if stratum:
                chosen.append(rng.choice(stratum))
        rest = [r for r in own if r not in chosen]
        chosen += rng.sample(rest, min(PER_MUNICIPALITY - len(chosen), len(rest)))
        picked += chosen
    for rule in forced:
        match = next((r for r in records if rule(r)), None)
        if match is not None and match not in picked:
            picked.append(match)
    return picked


def project_rules(records):
    """The cases the session plan requires in every sample."""
    zones: dict[tuple[str, str], int] = {}
    for r in records:
        if r["kind"] == "area":
            key = (r["municipality_code"], r["cod"])
            zones[key] = zones.get(key, 0) + 1
    lowest = min((r for r in records if r["kind"] == "area"), key=lambda r: Decimal(r["value_per_m2"]))
    rules = [
        lambda r: (r["municipality_code"], r["zone"], r["cod"], r["kind"]) == ("001", "01", "004", "area"),
        lambda r: r["kind"] == "area" and zones[(r["municipality_code"], r["cod"])] > 1,
        lambda r: r == lowest,
        lambda r: bool(r["spill"]),
    ]
    rules += [lambda r, page=page: r["source_page"] == page for page in sorted(BOUNDARY_PAGES)]
    return rules


def _number(text: str) -> Decimal:
    return Decimal(text.replace(",", ""))


def compare(record, seen) -> list[tuple[str, str, str]]:
    """(field, extracted, read from the image) for every field that differs."""
    pairs = [("cod", record["cod"], seen["cod"], str)]
    if record["kind"] == "area":
        pairs += [("area_type", record["area_type"], seen["type"], lambda t: "".join(t.split())),
                  ("frontage_m", record["frontage_m"], seen["frontage"], _number),
                  ("depth_m", record["depth_m"], seen["depth"], _number),
                  ("lot_area_m2", record["lot_area_m2"], seen["area"], _number)]
    else:
        pairs.append(("street_name", record["street_name"], seen["street"], lambda t: " ".join(t.split())))
    pairs += [("value_per_m2", record["value_per_m2"], seen["value"], _number),
              ("blocks", record["blocks"].replace("|", " "), seen["zones"].get(record["zone"], ""), str.split)]
    return [(field, ours, theirs) for field, ours, theirs, norm in pairs if norm(ours) != norm(theirs)]


def results(picked, readings) -> list[dict]:
    """V5 outcome per municipality; every sampled record must have a reading."""
    missing = [n for n in range(1, len(picked) + 1) if str(n) not in readings]
    if missing:
        raise ValueError(f"records without a reading: {missing[:10]}")
    out: dict[str, dict] = {}
    for number, record in enumerate(picked, 1):
        row = out.setdefault(record["municipality_code"], {
            "municipality_code": record["municipality_code"], "sampled": 0, "differences": 0})
        row["sampled"] += 1
        row["differences"] += len(compare(record, readings[str(number)]))
    return [{**row, "passed": row["differences"] == 0, "seed": SEED} for _, row in sorted(out.items())]


def write_summary(rows: list[dict], path: Path) -> None:
    """The per-municipality outcome, for the generator to quote in its reports."""
    path.write_text(json.dumps(rows, indent=2, sort_keys=True) + "\n", encoding="utf-8")


REGISTER_SQL = """
BEGIN;
SET LOCAL ROLE :"role";
WITH edition AS (
    SELECT id FROM catalog.value_table_edition WHERE jurisdiction = 'MX-MEX' AND year = 2027
), incoming AS (
    SELECT e.id AS edition_id, (r->>'passed')::boolean AS passed,
           (r - 'passed') || jsonb_build_object('seed', :seed, 'method', 'blind visual reading of page crops by an AI model') AS details
    FROM edition e, jsonb_array_elements(:'results'::jsonb) r
)
INSERT INTO catalog.validation_run (edition_id, check_code, passed, details, pipeline_version)
SELECT i.edition_id, 'V5', i.passed, i.details, :'version' FROM incoming i
WHERE NOT EXISTS (
    SELECT 1 FROM catalog.validation_run v
    WHERE v.edition_id = i.edition_id AND v.check_code = 'V5' AND v.passed = i.passed
      AND v.details = i.details AND v.pipeline_version = :'version');
SELECT passed, count(*) FROM catalog.validation_run WHERE check_code = 'V5' GROUP BY passed;
COMMIT;
"""


def register(rows: list[dict]) -> None:
    version = subprocess.run(["git", "rev-parse", "--short", "HEAD"], check=True, capture_output=True,
                             text=True, cwd=Path(__file__).parent).stdout.strip()
    env = {"PGPORT": "5433", "PGDATABASE": "academia", **os.environ}
    subprocess.run(["psql", "-X", "-v", "ON_ERROR_STOP=1", "--set", f"role={env.get('DB_ROLE', 'academia_owner')}",
                    "--set", f"results={json.dumps(rows)}", "--set", f"seed={SEED}", "--set", f"version={version}"],
                   input=REGISTER_SQL, text=True, check=True, env=env)


# --- rendering ---------------------------------------------------------------

def page_rows(pdf: Path, page: int) -> list[tuple[float, list[str]]]:
    """Visual rows of a page as (top in points, words left to right)."""
    xml = subprocess.run(["pdftotext", "-f", str(page), "-l", str(page), "-bbox", str(pdf), "-"],
                         check=True, capture_output=True, text=True).stdout
    words = sorted((float(y), float(x), w) for x, y, w in
                   re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)"[^>]*>([^<]*)</word>', xml))
    rows: list[tuple[float, list[tuple[float, str]]]] = []
    for y, x, word in words:
        if not rows or y - rows[-1][0] > 3:
            rows.append((y, []))
        rows[-1][1].append((x, word.replace("&amp;", "&").replace("&apos;", "'").replace("&quot;", '"')))
    return [(y, [w for _, w in sorted(items)]) for y, items in rows]


def _is_title(words: list[str]) -> bool:
    return "".join(words).startswith(("ÁREAHOMOG", "BANDADEVALOR"))


def find_row(rows, text: str, line: int) -> int:
    """Index of the visual row printed as layout-text line `line` (1-based)."""
    lines = text.split("\n")
    key = "".join(lines[line - 1].split())
    nth = sum("".join(x.split()) == key for x in lines[:line - 1])
    return [i for i, (_, words) in enumerate(rows) if "".join(words) == key][nth]


def block_bounds(rows, index: int, kind: str) -> tuple[float, float]:
    """Top and bottom (points) of the printed block that holds row `index`."""
    start = index
    if kind == "area":
        while start > 0 and not _is_title(rows[start][1]):
            start -= 1
    end = index + 1
    while end < len(rows) and not _is_title(rows[end][1]):
        if kind == "band" and any(re.fullmatch(r"[A-ZÁÉÍÓÚÑ].*", w) for w in rows[end][1]):
            break
        end += 1
    bottom = rows[end][0] if end < len(rows) else rows[-1][0] + 12
    return rows[start][0] - 2, min(bottom, rows[end - 1][0] + 14)


def crop(pdf: Path, page: int, top: float, bottom: float) -> tuple[int, list[bytes]]:
    scale = DPI / 72
    width = int(595 * scale)
    raw = subprocess.run(["pdftoppm", "-gray", "-r", str(DPI), "-f", str(page), "-l", str(page), "-x", "0",
                          "-y", str(int(top * scale)), "-W", str(width), "-H", str(int((bottom - top) * scale)),
                          str(pdf)], check=True, capture_output=True).stdout
    _, size, _, pixels = raw.split(b"\n", 3)
    w, h = map(int, size.split())
    return w, [pixels[i * w:(i + 1) * w] for i in range(h)]


GLYPHS = ("111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001",
          "111100111001111", "111100111101111", "111001001001001", "111101111101111", "111101111001111")


def label(number: int, width: int, zoom: int = 3) -> list[bytes]:
    """A separator bar followed by the sample number drawn with a 3x5 font."""
    lines = [b"\x00" * width] * 3
    for row in range(5):
        pixels = bytearray(b"\xff" * width)
        for place, digit in enumerate(f"{number:03d}"):
            for col in range(3):
                if GLYPHS[int(digit)][row * 3 + col] == "1":
                    x = 4 + (place * 4 + col) * zoom
                    pixels[x:x + zoom] = b"\x00" * zoom
        lines += [bytes(pixels)] * zoom
    return lines


def write_png(path: Path, width: int, lines: list[bytes]) -> None:
    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))
    header = struct.pack(">IIBBBBB", width, len(lines), 8, 0, 0, 0, 0)
    body = zlib.compress(b"".join(b"\x00" + line for line in lines))
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", body) + chunk(b"IEND", b""))


def render(pdf: Path, records, out: Path) -> int:
    sheet: list[bytes] = []
    sheets = 0
    width = 0
    for number, record in enumerate(records, 1):
        pieces = [(int(record["source_page"]), int(record["source_line"]), record["kind"])]
        pieces += [(int(p), int(l), "spill") for p, l in
                   (item.split(":") for item in re.split(r"[|;]", record["spill"]) if item)]
        strip: list[bytes] = []
        for page, line, kind in pieces:
            rows = page_rows(pdf, page)
            index = find_row(rows, pdf_page_text(pdf, page), line)
            width, lines = crop(pdf, page, *block_bounds(rows, index, record["kind"] if kind != "spill" else "area"))
            strip += lines
        strip = label(number, width) + strip
        if sheet and len(sheet) + len(strip) > SHEET_HEIGHT:
            sheets += 1
            write_png(out / f"sheet_{sheets:02d}.png", width, sheet)
            sheet = []
        sheet += strip
    sheets += 1
    write_png(out / f"sheet_{sheets:02d}.png", width, sheet)
    return sheets


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("command", choices=("render", "compare", "summary", "register"))
    parser.add_argument("--pdf", type=Path)
    parser.add_argument("--out", type=Path, required=True, help="folder holding the sheets or readings")
    args = parser.parse_args(argv)
    records = load_records()
    picked = sample(records, forced=project_rules(records))
    if args.command == "render":
        args.out.mkdir(parents=True, exist_ok=True)
        print(f"seed={SEED} records={len(picked)} sheets={render(args.pdf, picked, args.out)}")
        return 0
    readings = {}
    for path in sorted(args.out.glob("reading_*.json")):
        readings.update(json.loads(path.read_text(encoding="utf-8")))
    if args.command in ("summary", "register"):
        rows = results(picked, readings)
        if args.command == "summary":
            write_summary(rows, args.out / "summary.json")
            print(f"summary.json: {len(rows)} municipalities, "
                  f"{sum(r['differences'] for r in rows)} differences")
        else:
            register(rows)
        return 0
    missing = [n for n in range(1, len(picked) + 1) if str(n) not in readings]
    differences = 0
    for number, record in enumerate(picked, 1):
        if str(number) in readings:
            for diff in compare(record, readings[str(number)]):
                differences += 1
                print(number, record["municipality_code"], record["source_page"], record["cod"], *diff, sep=" | ")
    print(f"records={len(picked)} read={len(picked) - len(missing)} differences={differences}")
    return 1 if differences or missing else 0


if __name__ == "__main__":
    sys.exit(main())
