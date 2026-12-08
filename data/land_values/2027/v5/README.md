# V5: cross-check of the 2027 land values against the page images

Run on 2026-12-08 with `data-pipeline/v5_sample.py` (seed 20261208) on Decree 386.

| Item | Result |
| --- | --- |
| Records sampled | 381 (about 3 per municipality, 125 municipalities, plus required cases) |
| Differences between CSV and PDF | 0 |
| Reader errors found and resolved | 8 (`differences.csv`) |
| Municipality changes checked on full pages | 8, 418, 715: row counts match the printed markers |

## Method and limits

- Each record was cropped from the page image and read by an AI model without seeing the CSV values.
  **This is not a human check** and not a certified appraiser's review.
- The first reading had 8 mistakes in long block lists (gaps filled in while writing ranges). Each was
  re-checked on the image; the numbers are not printed. These re-checks were not blind.
- The optional NotebookLM comparison was not run.
- `reading_all.json` is evidence only. It is never loaded as data.
- The edition stays `draft`: the open appraisal criteria are still pending.

## Files

- `reading_all.json`: what the model read from each crop, by sample number.
- `differences.csv`: every difference the comparison raised and how it was resolved.
- `summary.json`: the outcome per municipality. `build_land_values.py` quotes it in each
  municipality's report and in the index; `validation_summary.json` never carries V5, because only
  `v5_sample.py` may write a V5 row.

## Reproduce

    python3 data-pipeline/v5_sample.py compare  --out data/land_values/2027/v5
    python3 data-pipeline/v5_sample.py summary  --out data/land_values/2027/v5
    python3 data-pipeline/v5_sample.py register --out data/land_values/2027/v5   # needs the lab database
    python3 -I data-pipeline/build_land_values.py --all                          # reports quote summary.json
