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

## Reproduce

    python3 data-pipeline/v5_sample.py compare --out data/land_values/2027/v5
    python3 data-pipeline/v5_sample.py register --out data/land_values/2027/v5   # needs the lab database
