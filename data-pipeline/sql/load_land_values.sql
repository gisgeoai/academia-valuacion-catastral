-- Load the land values of ONE municipality from the CSV files of the current directory, in one transaction.
-- Run it through data-pipeline/load_land_values.py: that script validates the files first (layer V1), runs
-- psql inside the municipality directory '<code>-<name>' (so the \copy file names below resolve) and sets
--   :role      role to SET LOCAL ROLE to
--   :summary   validation_summary.json of the municipality
--   :controls  JSON with the first row of each CSV file, re-read from the database after loading.
-- Idempotent: zones, areas and bands are upserts on their natural key, blocks are replaced per record
-- and validation_run only gains a row when its result, details or pipeline version are new.
-- The edition MX-MEX 2027 must already exist (load_catalogs.py); this script never creates it and
-- never changes its status, whatever it is: only data-pipeline/promote_edition.py moves an edition
-- from 'draft' to 'validated' or 'in_force', and only with the V1-V5 evidence. Rows documented as
-- source exceptions (quarantine) are not in the CSV files and are never inserted.
\set ON_ERROR_STOP 1
SET client_min_messages = warning;
BEGIN;
SET LOCAL ROLE :"role";

CREATE TEMP TABLE stage_area (
    municipality_code text, zone text, cod text, area_type text, blocks text, frontage_m text, depth_m text,
    lot_area_m2 text, value_per_m2 text, source_page text, source_line text, spill text, pdf_sha256 text
) ON COMMIT DROP;
CREATE TEMP TABLE stage_band (
    municipality_code text, zone text, street_name text, cod text, blocks text, value_per_m2 text,
    source_page text, source_line text, spill text, pdf_sha256 text
) ON COMMIT DROP;
\copy stage_area FROM 'homogeneous_areas.csv' WITH (FORMAT csv, HEADER match)
\copy stage_band FROM 'value_bands.csv' WITH (FORMAT csv, HEADER match)

-- The edition and its decree must exist and be the one the CSV files were extracted from.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM catalog.value_table_edition WHERE jurisdiction = 'MX-MEX' AND year = 2027) THEN
        RAISE EXCEPTION 'edition MX-MEX 2027 not found: run data-pipeline/load_catalogs.py first (this loader never creates it)';
    END IF;
    IF EXISTS (
        SELECT 1
        FROM (SELECT pdf_sha256 FROM stage_area UNION SELECT pdf_sha256 FROM stage_band) s
        WHERE s.pdf_sha256 IS DISTINCT FROM (
            SELECT d.sha256 FROM catalog.value_table_edition e
            JOIN catalog.source_document d ON d.id = e.source_document_id
            WHERE e.jurisdiction = 'MX-MEX' AND e.year = 2027)
    ) THEN
        RAISE EXCEPTION 'pdf_sha256 of the CSV files differs from the decree registered for edition MX-MEX 2027';
    END IF;
    IF EXISTS (
        SELECT 1
        FROM (SELECT municipality_code FROM stage_area UNION SELECT municipality_code FROM stage_band) s
        LEFT JOIN catalog.municipality m ON m.jurisdiction = 'MX-MEX' AND m.cadastral_code = s.municipality_code
        WHERE m.id IS NULL
    ) THEN
        RAISE EXCEPTION 'municipality_code of the CSV files not found in catalog.municipality';
    END IF;
END $$;

SELECT id AS edition_id FROM catalog.value_table_edition WHERE jurisdiction = 'MX-MEX' AND year = 2027 \gset

-- Zones: one per (municipality, zone) that appears in either file.
INSERT INTO catalog.homogeneous_zone (edition_id, municipality_id, zone_code)
SELECT DISTINCT :'edition_id'::uuid, m.id, z.zone
FROM (SELECT municipality_code, zone FROM stage_area UNION SELECT municipality_code, zone FROM stage_band) z
JOIN catalog.municipality m ON m.jurisdiction = 'MX-MEX' AND m.cadastral_code = z.municipality_code
ON CONFLICT (edition_id, municipality_id, zone_code) DO NOTHING;

-- Homogeneous areas, keyed as printed: (edition, municipality, zone, cod).
INSERT INTO catalog.homogeneous_area
    (edition_id, municipality_id, zone_code, cod, area_type, frontage_m, depth_m, lot_area_m2,
     value_per_m2, source_page, source_line)
SELECT :'edition_id'::uuid, m.id, s.zone, s.cod, s.area_type, s.frontage_m::numeric(10,2),
       s.depth_m::numeric(10,2), s.lot_area_m2::numeric(12,2), s.value_per_m2::numeric(14,2),
       s.source_page::integer, s.source_line::integer
FROM stage_area s
JOIN catalog.municipality m ON m.jurisdiction = 'MX-MEX' AND m.cadastral_code = s.municipality_code
ON CONFLICT (edition_id, municipality_id, zone_code, cod) DO UPDATE
    SET area_type = EXCLUDED.area_type, frontage_m = EXCLUDED.frontage_m, depth_m = EXCLUDED.depth_m,
        lot_area_m2 = EXCLUDED.lot_area_m2, value_per_m2 = EXCLUDED.value_per_m2,
        source_page = EXCLUDED.source_page, source_line = EXCLUDED.source_line;

-- Blocks of each area are replaced as a set.
DELETE FROM catalog.homogeneous_area_block b
USING catalog.homogeneous_area a, catalog.municipality m, stage_area s
WHERE b.homogeneous_area_id = a.id
  AND a.edition_id = :'edition_id'::uuid AND a.municipality_id = m.id
  AND m.jurisdiction = 'MX-MEX' AND m.cadastral_code = s.municipality_code
  AND a.zone_code = s.zone AND a.cod = s.cod;

INSERT INTO catalog.homogeneous_area_block (homogeneous_area_id, block_code)
SELECT a.id, blk
FROM stage_area s
JOIN catalog.municipality m ON m.jurisdiction = 'MX-MEX' AND m.cadastral_code = s.municipality_code
JOIN catalog.homogeneous_area a
  ON a.edition_id = :'edition_id'::uuid AND a.municipality_id = m.id AND a.zone_code = s.zone AND a.cod = s.cod
CROSS JOIN LATERAL string_to_table(s.blocks, '|') AS blk;

-- Value bands, keyed as printed: (edition, municipality, zone, cod, page, line).
-- band_side and street_key are not published in the decree and stay NULL.
INSERT INTO catalog.value_band
    (edition_id, municipality_id, zone_code, street_name, cod, value_per_m2, source_page, source_line)
SELECT :'edition_id'::uuid, m.id, s.zone, s.street_name, s.cod, s.value_per_m2::numeric(14,2),
       s.source_page::integer, s.source_line::integer
FROM stage_band s
JOIN catalog.municipality m ON m.jurisdiction = 'MX-MEX' AND m.cadastral_code = s.municipality_code
ON CONFLICT ON CONSTRAINT value_band_printed_row_key DO UPDATE
    SET street_name = EXCLUDED.street_name, value_per_m2 = EXCLUDED.value_per_m2;

DELETE FROM catalog.value_band_block b
USING catalog.value_band v, catalog.municipality m, stage_band s
WHERE b.value_band_id = v.id
  AND v.edition_id = :'edition_id'::uuid AND v.municipality_id = m.id
  AND m.jurisdiction = 'MX-MEX' AND m.cadastral_code = s.municipality_code
  AND v.zone_code = s.zone AND v.cod = s.cod
  AND v.source_page = s.source_page::integer AND v.source_line = s.source_line::integer;

INSERT INTO catalog.value_band_block (value_band_id, block_code)
SELECT v.id, blk
FROM stage_band s
JOIN catalog.municipality m ON m.jurisdiction = 'MX-MEX' AND m.cadastral_code = s.municipality_code
JOIN catalog.value_band v
  ON v.edition_id = :'edition_id'::uuid AND v.municipality_id = m.id AND v.zone_code = s.zone
 AND v.cod = s.cod AND v.source_page = s.source_page::integer AND v.source_line = s.source_line::integer
CROSS JOIN LATERAL string_to_table(s.blocks, '|') AS blk;

-- Results of V1-V4 as run by build_land_values.py (validation_summary.json), one set per municipality.
-- V5 is never written here. A row is added only when no identical result exists, so a repeated load adds nothing.
CREATE TEMP TABLE stage_check ON COMMIT DROP AS
SELECT c.key AS check_code, (c.value ->> 'passed')::boolean AS passed,
       (c.value -> 'details') || jsonb_build_object(
           'municipality', :'summary'::jsonb ->> 'municipality',
           'municipality_code', :'summary'::jsonb ->> 'municipality_code',
           'pdf_pages', :'summary'::jsonb -> 'pdf_pages') AS details,
       :'summary'::jsonb ->> 'pipeline_version' AS pipeline_version
FROM jsonb_each(:'summary'::jsonb -> 'checks') c
WHERE c.key IN ('V1', 'V2', 'V3', 'V4');

INSERT INTO catalog.validation_run (edition_id, check_code, passed, details, pipeline_version)
SELECT :'edition_id'::uuid, s.check_code, s.passed, s.details, s.pipeline_version
FROM stage_check s
WHERE NOT EXISTS (
    SELECT 1 FROM catalog.validation_run r
    WHERE r.edition_id = :'edition_id'::uuid AND r.check_code = s.check_code AND r.passed = s.passed
      AND r.details = s.details AND r.pipeline_version = s.pipeline_version);

-- psql does not substitute variables inside $$ blocks: pass summary and controls as transaction settings.
SELECT set_config('load.summary', :'summary', true), set_config('load.controls', :'controls', true);

-- Post-load checks: the database holds exactly what the CSV files hold for this municipality.
-- Any failure rolls everything back.
DO $$
DECLARE
    v_edition uuid := (SELECT id FROM catalog.value_table_edition WHERE jurisdiction = 'MX-MEX' AND year = 2027);
    v_munis uuid[] := ARRAY(
        SELECT DISTINCT m.id FROM catalog.municipality m
        WHERE m.jurisdiction = 'MX-MEX' AND m.cadastral_code IN
            (SELECT municipality_code FROM stage_area UNION SELECT municipality_code FROM stage_band));
    v_expected bigint;
    v_actual bigint;
    c jsonb := current_setting('load.controls')::jsonb;
    v_count bigint;
    v_code text;
BEGIN
    SELECT count(*) INTO v_expected FROM stage_area;
    SELECT count(*) INTO v_actual FROM catalog.homogeneous_area
        WHERE edition_id = v_edition AND municipality_id = ANY (v_munis);
    IF v_actual <> v_expected THEN
        RAISE EXCEPTION 'homogeneous_area rows: % in database, % in CSV', v_actual, v_expected;
    END IF;

    SELECT count(*) INTO v_expected FROM stage_band;
    SELECT count(*) INTO v_actual FROM catalog.value_band
        WHERE edition_id = v_edition AND municipality_id = ANY (v_munis);
    IF v_actual <> v_expected THEN
        RAISE EXCEPTION 'value_band rows: % in database, % in CSV', v_actual, v_expected;
    END IF;

    SELECT coalesce(sum(cardinality(string_to_array(blocks, '|'))), 0) INTO v_expected FROM stage_area;
    SELECT count(*) INTO v_actual FROM catalog.homogeneous_area_block b
        JOIN catalog.homogeneous_area a ON a.id = b.homogeneous_area_id
        WHERE a.edition_id = v_edition AND a.municipality_id = ANY (v_munis);
    IF v_actual <> v_expected THEN
        RAISE EXCEPTION 'homogeneous_area_block rows: % in database, % in CSV', v_actual, v_expected;
    END IF;

    SELECT coalesce(sum(cardinality(string_to_array(blocks, '|'))), 0) INTO v_expected FROM stage_band;
    SELECT count(*) INTO v_actual FROM catalog.value_band_block b
        JOIN catalog.value_band v ON v.id = b.value_band_id
        WHERE v.edition_id = v_edition AND v.municipality_id = ANY (v_munis);
    IF v_actual <> v_expected THEN
        RAISE EXCEPTION 'value_band_block rows: % in database, % in CSV', v_actual, v_expected;
    END IF;

    SELECT count(*) INTO v_expected FROM
        (SELECT municipality_code, zone FROM stage_area UNION SELECT municipality_code, zone FROM stage_band) z;
    SELECT count(*) INTO v_actual FROM catalog.homogeneous_zone
        WHERE edition_id = v_edition AND municipality_id = ANY (v_munis);
    IF v_actual <> v_expected THEN
        RAISE EXCEPTION 'homogeneous_zone rows: % in database, % in CSV', v_actual, v_expected;
    END IF;

    -- Exactly one municipality per run: the CSV files, the summary and the controls name the same code.
    SELECT count(DISTINCT municipality_code), min(municipality_code) INTO v_count, v_code FROM
        (SELECT municipality_code FROM stage_area UNION ALL SELECT municipality_code FROM stage_band) s;
    IF v_count <> 1 OR v_code IS DISTINCT FROM c ->> 'municipality_code'
       OR v_code IS DISTINCT FROM current_setting('load.summary')::jsonb ->> 'municipality_code' THEN
        RAISE EXCEPTION 'CSV files hold % municipality codes (%), controls name %', v_count, v_code, c ->> 'municipality_code';
    END IF;

    -- Control record of this municipality: the first row of its CSV file, re-read from the database with
    -- the number of blocks it has there.
    IF NOT EXISTS (
        SELECT 1 FROM catalog.homogeneous_area a
        JOIN catalog.municipality m ON m.id = a.municipality_id
        WHERE a.edition_id = v_edition AND m.jurisdiction = 'MX-MEX' AND m.cadastral_code = c ->> 'municipality_code'
          AND a.zone_code = c -> 'area' ->> 'zone' AND a.cod = c -> 'area' ->> 'cod'
          AND a.area_type = c -> 'area' ->> 'area_type'
          AND a.frontage_m = (c -> 'area' ->> 'frontage_m')::numeric AND a.depth_m = (c -> 'area' ->> 'depth_m')::numeric
          AND a.lot_area_m2 = (c -> 'area' ->> 'lot_area_m2')::numeric
          AND a.value_per_m2 = (c -> 'area' ->> 'value_per_m2')::numeric
          AND a.source_page = (c -> 'area' ->> 'source_page')::integer
          AND a.source_line = (c -> 'area' ->> 'source_line')::integer
          AND (SELECT count(*) FROM catalog.homogeneous_area_block b WHERE b.homogeneous_area_id = a.id)
              = (c -> 'area' ->> 'blocks')::bigint
    ) THEN
        RAISE EXCEPTION 'area control record (municipality %, zona %, COD %) does not match its CSV row',
            c ->> 'municipality_code', c -> 'area' ->> 'zone', c -> 'area' ->> 'cod';
    END IF;

    IF c -> 'band' IS NOT NULL AND jsonb_typeof(c -> 'band') = 'object' AND NOT EXISTS (
        SELECT 1 FROM catalog.value_band v
        JOIN catalog.municipality m ON m.id = v.municipality_id
        WHERE v.edition_id = v_edition AND m.jurisdiction = 'MX-MEX' AND m.cadastral_code = c ->> 'municipality_code'
          AND v.zone_code = c -> 'band' ->> 'zone' AND v.cod = c -> 'band' ->> 'cod'
          AND v.street_name = c -> 'band' ->> 'street_name'
          AND v.value_per_m2 = (c -> 'band' ->> 'value_per_m2')::numeric
          AND v.source_page = (c -> 'band' ->> 'source_page')::integer
          AND v.source_line = (c -> 'band' ->> 'source_line')::integer
          AND (SELECT count(*) FROM catalog.value_band_block b WHERE b.value_band_id = v.id)
              = (c -> 'band' ->> 'blocks')::bigint
    ) THEN
        RAISE EXCEPTION 'band control record (municipality %, zona %, COD %) does not match its CSV row',
            c ->> 'municipality_code', c -> 'band' ->> 'zone', c -> 'band' ->> 'cod';
    END IF;

    -- Extra control for Cuautitlan, checked by hand on PDF p. 3: zona 01, COD 004, H3, 7 x 15 = 105, $3,263.00,
    -- manzanas 19 + 16 = 35 on two lines.
    IF c ->> 'municipality_code' = '001' AND NOT EXISTS (
        SELECT 1 FROM catalog.homogeneous_area a
        JOIN catalog.municipality m ON m.id = a.municipality_id
        WHERE a.edition_id = v_edition AND m.jurisdiction = 'MX-MEX' AND m.cadastral_code = '001'
          AND a.zone_code = '01' AND a.cod = '004' AND a.area_type = 'H3'
          AND a.frontage_m = 7 AND a.depth_m = 15 AND a.lot_area_m2 = 105 AND a.value_per_m2 = 3263.00
          AND a.source_page = 3
          AND (SELECT count(*) FROM catalog.homogeneous_area_block b WHERE b.homogeneous_area_id = a.id) = 35
          AND (SELECT cardinality(string_to_array(s.blocks, '|')) FROM stage_area s
               WHERE s.municipality_code = '001' AND s.zone = '01' AND s.cod = '004') = 35
    ) THEN
        RAISE EXCEPTION 'control record (Cuautitlan zona 01 COD 004, PDF p. 3) does not match Decree 386';
    END IF;
END $$;

COMMIT;

SELECT 'homogeneous_area' AS catalog, count(*) AS rows FROM catalog.homogeneous_area
UNION ALL SELECT 'homogeneous_area_block', count(*) FROM catalog.homogeneous_area_block
UNION ALL SELECT 'value_band', count(*) FROM catalog.value_band
UNION ALL SELECT 'value_band_block', count(*) FROM catalog.value_band_block
UNION ALL SELECT 'homogeneous_zone', count(*) FROM catalog.homogeneous_zone
UNION ALL SELECT 'validation_run', count(*) FROM catalog.validation_run;
