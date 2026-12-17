"""Tests for the Parquet build of the published land-value tables (steps E4-E6).

The fixtures are two tiny municipality folders written in a temporary directory with the same columns
as data/land_values/2027/*/. The last test rebuilds the committed Parquet files from the committed
CSV files and checks they are byte-identical (skipped when the Parquet files are absent).
"""

from __future__ import annotations

import csv
import hashlib
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

try:
    import duckdb
except ModuleNotFoundError:  # pragma: no cover - CI installs data-pipeline/requirements.txt
    duckdb = None

bp = None
if duckdb is not None:
    import build_land_values_parquet as bp  # noqa: E402

REPO = Path(__file__).resolve().parents[2]
SHA = "a" * 64
AREA_COLUMNS = [
    "municipality_code", "zone", "cod", "area_type", "blocks", "frontage_m", "depth_m",
    "lot_area_m2", "value_per_m2", "source_page", "source_line", "spill", "pdf_sha256",
]
BAND_COLUMNS = [
    "municipality_code", "zone", "street_name", "cod", "blocks", "value_per_m2", "source_page",
    "source_line", "spill", "pdf_sha256",
]


def write_csv(path: Path, columns: list[str], rows: list[dict[str, str]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=columns, lineterminator="\n")
        writer.writeheader()
        for row in rows:
            writer.writerow({c: row.get(c, "") for c in columns})


def area(m: str, z: str, cod: str, blocks: str, value: str = "100.00", page: str = "3") -> dict[str, str]:
    return {
        "municipality_code": m, "zone": z, "cod": cod, "area_type": "H3", "blocks": blocks,
        "frontage_m": "7", "depth_m": "15", "lot_area_m2": "105", "value_per_m2": value,
        "source_page": page, "source_line": "8", "spill": "", "pdf_sha256": SHA,
    }


def band(m: str, z: str, street: str, cod: str, blocks: str) -> dict[str, str]:
    return {
        "municipality_code": m, "zone": z, "street_name": street, "cod": cod, "blocks": blocks,
        "value_per_m2": "150.00", "source_page": "3", "source_line": "21", "spill": "", "pdf_sha256": SHA,
    }


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


@unittest.skipIf(bp is None, "duckdb is not installed (pip install -r data-pipeline/requirements.txt)")
class BuildParquetTest(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.src = self.root / "2027"
        write_csv(self.src / "001-uno/homogeneous_areas.csv", AREA_COLUMNS, [
            area("001", "01", "004", "019|022|023"),
            area("001", "02", "004", "019"),
            area("001", "01", "005", "020", value="200.00"),
        ])
        write_csv(self.src / "001-uno/value_bands.csv", BAND_COLUMNS, [
            band("001", "01", "AVENIDA DE LOS FRESNOS", "306", "019|020"),
            band("001", "01", "CALLE 2", "307", "019"),
        ])
        write_csv(self.src / "002-dos/homogeneous_areas.csv", AREA_COLUMNS, [area("002", "01", "001", "001|002")])
        write_csv(self.src / "002-dos/value_bands.csv", BAND_COLUMNS, [])
        self.out = self.root / "out"

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def build(self) -> dict:
        return bp.build(self.src, self.out, decree_sha256=SHA, pipeline_version="test")

    def rows(self, name: str, order: str) -> list[tuple]:
        con = duckdb.connect()
        return con.execute(f"SELECT * FROM read_parquet('{self.out / name}') ORDER BY {order}").fetchall()

    def test_areas_keep_one_row_per_municipality_zone_and_code(self) -> None:
        self.build()
        rows = self.rows(bp.AREAS_FILE, "municipality_code, zone, cod")
        self.assertEqual([(r[0], r[1], r[2]) for r in rows],
                         [("001", "01", "004"), ("001", "01", "005"), ("001", "02", "004"), ("002", "01", "001")])
        con = duckdb.connect()
        counts = con.execute(
            f"SELECT cod, zone, block_count, value_per_m2 FROM read_parquet('{self.out / bp.AREAS_FILE}')"
            " WHERE municipality_code = '001' ORDER BY zone, cod").fetchall()
        self.assertEqual([(c[0], c[1], c[2]) for c in counts], [("004", "01", 3), ("005", "01", 1), ("004", "02", 1)])
        self.assertEqual(str(counts[1][3]), "200.00")

    def test_blocks_get_the_cadastral_block_key_area_and_bands(self) -> None:
        self.build()
        con = duckdb.connect()
        rows = con.execute(
            f"SELECT block_key, municipality_code, zone, block, area_cod, band_cods "
            f"FROM read_parquet('{self.out / bp.BLOCKS_FILE}') ORDER BY block_key").fetchall()
        self.assertEqual(len(rows), 7)
        first = rows[0]
        self.assertEqual(first[:5], ("00101019", "001", "01", "019", "004"))
        self.assertEqual(first[5], ["306", "307"])
        no_band = [r for r in rows if r[0] == "00101023"][0]
        self.assertEqual(no_band[5], [])

    def test_bands_keep_their_blocks_as_a_list(self) -> None:
        self.build()
        con = duckdb.connect()
        rows = con.execute(
            f"SELECT cod, street_name, blocks FROM read_parquet('{self.out / bp.BANDS_FILE}') ORDER BY cod").fetchall()
        self.assertEqual(rows[0], ("306", "AVENIDA DE LOS FRESNOS", ["019", "020"]))

    def test_rebuilding_gives_byte_identical_files(self) -> None:
        self.build()
        first = {name: sha(self.out / name) for name in bp.OUTPUT_FILES}
        self.build()
        self.assertEqual(first, {name: sha(self.out / name) for name in bp.OUTPUT_FILES})

    def test_manifest_records_sources_outputs_and_checks(self) -> None:
        manifest = self.build()
        on_disk = json.loads((self.out / bp.MANIFEST_FILE).read_text(encoding="utf-8"))
        self.assertEqual(manifest, on_disk)
        self.assertEqual(manifest["source"]["pdf_sha256"], SHA)
        self.assertEqual(manifest["counts"], {"homogeneous_areas": 4, "blocks": 7, "value_bands": 2})
        for name in bp.OUTPUT_FILES:
            self.assertEqual(manifest["files"][name]["sha256"], sha(self.out / name))
        self.assertEqual(manifest["v6"]["errors"], [])

    def test_v6_rejects_a_block_in_two_areas_of_the_same_zone(self) -> None:
        write_csv(self.src / "002-dos/homogeneous_areas.csv", AREA_COLUMNS, [
            area("002", "01", "001", "001|002"), area("002", "01", "002", "002")])
        with self.assertRaises(bp.V6Error) as caught:
            self.build()
        self.assertIn("00201002", str(caught.exception))
        self.assertFalse((self.out / bp.BLOCKS_FILE).exists())

    def test_v6_rejects_a_band_block_outside_every_area(self) -> None:
        write_csv(self.src / "002-dos/value_bands.csv", BAND_COLUMNS, [band("002", "01", "CALLE 9", "300", "009")])
        with self.assertRaises(bp.V6Error) as caught:
            self.build()
        self.assertIn("00201009", str(caught.exception))

    def test_v6_rejects_a_malformed_key(self) -> None:
        write_csv(self.src / "002-dos/homogeneous_areas.csv", AREA_COLUMNS, [area("002", "1", "001", "001")])
        with self.assertRaises(bp.V6Error):
            self.build()

    def test_v6_rejects_mixed_decree_hashes(self) -> None:
        other = area("002", "01", "001", "001")
        other["pdf_sha256"] = "b" * 64
        write_csv(self.src / "002-dos/homogeneous_areas.csv", AREA_COLUMNS, [other])
        with self.assertRaises(bp.V6Error):
            self.build()


@unittest.skipIf(bp is None, "duckdb is not installed")
class CommittedParquetTest(unittest.TestCase):
    def test_committed_parquet_matches_a_rebuild_of_the_committed_csv(self) -> None:
        committed = REPO / "data/land_values/2027/parquet"
        manifest_path = committed / bp.MANIFEST_FILE if bp else None
        if manifest_path is None or not manifest_path.exists():
            self.skipTest("no committed Parquet files")
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        with tempfile.TemporaryDirectory() as tmp:
            rebuilt = bp.build(REPO / "data/land_values/2027", Path(tmp))
        self.assertEqual(rebuilt, manifest, "committed Parquet is stale: run build_land_values_parquet.py")
        self.assertEqual(manifest["counts"]["homogeneous_areas"], 9092)
        self.assertEqual(manifest["counts"]["blocks"], 183281)


if __name__ == "__main__":
    unittest.main()
