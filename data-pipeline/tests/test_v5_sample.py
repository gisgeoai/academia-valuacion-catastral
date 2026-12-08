import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import v5_sample as v5


def area(muni="001", zone="01", cod="004", value="10.00", blocks="019", page="3", line="8", spill=""):
    return {"kind": "area", "municipality_code": muni, "zone": zone, "cod": cod, "area_type": "H3",
            "blocks": blocks, "frontage_m": "7", "depth_m": "15", "lot_area_m2": "105",
            "value_per_m2": value, "source_page": page, "source_line": line, "spill": spill}


def band(muni="001", cod="306"):
    return {"kind": "band", "municipality_code": muni, "zone": "01", "street_name": "AVENIDA  UNO",
            "cod": cod, "blocks": "028|037", "value_per_m2": "3411.00", "source_page": "3",
            "source_line": "21", "spill": ""}


class SampleTest(unittest.TestCase):
    def setUp(self):
        self.records = [area(cod=f"{i:03d}", line=str(i)) for i in range(1, 9)] + [band()] + \
                       [area(muni="002", cod=f"{i:03d}", line=str(i)) for i in range(1, 6)]

    def test_takes_three_per_municipality_including_a_band(self):
        picked = v5.sample(self.records, seed=1)
        first = [r for r in picked if r["municipality_code"] == "001"]
        self.assertEqual(3, len(first))
        self.assertIn("band", {r["kind"] for r in first})
        self.assertEqual(6, len(picked))

    def test_same_seed_gives_same_sample(self):
        self.assertEqual(v5.sample(self.records, seed=7), v5.sample(self.records, seed=7))

    def test_forced_records_are_added_once(self):
        forced = lambda r: r["municipality_code"] == "001" and r["cod"] == "004"
        picked = v5.sample(self.records, seed=1, forced=[forced])
        self.assertEqual(1, sum(forced(r) for r in picked))


class CompareTest(unittest.TestCase):
    def seen_area(self, **changes):
        seen = {"cod": "004", "type": "H 3", "frontage": "7", "depth": "15", "area": "105",
                "value": "10.00", "zones": {"01": "019"}}
        return {**seen, **changes}

    def test_matching_area_has_no_differences(self):
        self.assertEqual([], v5.compare(area(), self.seen_area()))

    def test_thousands_separators_are_ignored(self):
        self.assertEqual([], v5.compare(area(value="3263.00"), self.seen_area(value="3,263.00")))

    def test_reports_each_different_field(self):
        diffs = v5.compare(area(), self.seen_area(value="11.00", zones={"01": "019 020"}))
        self.assertEqual(["value_per_m2", "blocks"], [d[0] for d in diffs])

    def test_missing_zone_is_a_difference(self):
        diffs = v5.compare(area(), self.seen_area(zones={"02": "019"}))
        self.assertEqual(["blocks"], [d[0] for d in diffs])

    def test_band_street_ignores_repeated_spaces(self):
        seen = {"cod": "306", "street": "AVENIDA UNO", "value": "3,411.00", "zones": {"01": "028 037"}}
        self.assertEqual([], v5.compare(band(), seen))


class ResultsTest(unittest.TestCase):
    SEEN = {"cod": "004", "type": "H 3", "frontage": "7", "depth": "15", "area": "105",
            "value": "10.00", "zones": {"01": "019"}}

    def test_one_result_per_municipality(self):
        picked = [area(), area(muni="002")]
        results = v5.results(picked, {"1": self.SEEN, "2": {**self.SEEN, "value": "11.00"}})
        self.assertEqual([("001", True, 0), ("002", False, 1)],
                         [(r["municipality_code"], r["passed"], r["differences"]) for r in results])

    def test_missing_reading_is_rejected(self):
        with self.assertRaises(ValueError):
            v5.results([area()], {})

    def test_results_carry_the_seed(self):
        self.assertEqual(v5.SEED, v5.results([area()], {"1": self.SEEN})[0]["seed"])

    def test_write_summary_round_trips(self):
        import json
        import tempfile
        from pathlib import Path
        rows = v5.results([area()], {"1": self.SEEN})
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "summary.json"
            v5.write_summary(rows, path)
            self.assertEqual(rows, json.loads(path.read_text(encoding="utf-8")))


if __name__ == "__main__":
    unittest.main()
