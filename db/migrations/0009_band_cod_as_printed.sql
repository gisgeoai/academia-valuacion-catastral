-- 0009_band_cod_as_printed: a value-band row is identified as the decree prints it.
--
-- Decree 386 repeats a band COD: the same street and COD under each area block it crosses (Chalco COD 371,
-- pp. 40 and 41, $4,104.00 on both), and the same COD in several zones with one value (Huehuetoca COD 302,
-- zonas 01 and 07, $3,364.00). A scan of PDF pp. 3-745 finds 91 such repeats, all with equal values.
-- 0001 made cod unique per municipality, which rejects all but the first row.
--
-- Manual Catastral del Estado de Mexico 2024 (Gaceta 29-may-2024), catalog rules 19 and 20: a band belongs to a
-- single homogeneous area and takes a new code when it changes area, and codes are unique within the municipality.
-- The decree does not follow rule 19 literally. That is open for a certified appraiser (criterio), so:
--   * the stored row keeps its printed identity (edition, municipality, zone, cod, page, line);
--   * V4 (data-pipeline/validate_land_values.py) errors when one band COD has different values or shares a
--     manzana inside a zone, and warns on a repeat with equal values.
-- Area and band codes are separate series (Toluca area COD 301 and band COD 301 coexist): they already live in
-- different tables and are keyed by (kind, COD) in V4. NULLS NOT DISTINCT keeps rows without a line unique too.

ALTER TABLE catalog.value_band
    DROP CONSTRAINT value_band_cod_key,
    ADD CONSTRAINT value_band_printed_row_key
        UNIQUE NULLS NOT DISTINCT (edition_id, municipality_id, zone_code, cod, source_page, source_line);

COMMENT ON CONSTRAINT value_band_printed_row_key ON catalog.value_band IS
    'One row per printed band row. The same cod may repeat across zones and blocks with equal values; '
    'V4 checks that consistency, the database does not.';
