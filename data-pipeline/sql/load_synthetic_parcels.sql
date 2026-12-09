-- Load the synthetic parcels of 2027 and their expected results in one transaction.
-- Run it through data-pipeline/load_synthetic_parcels.py: that script validates both files first,
-- sets :role and runs psql from the repository root, so the paths below resolve.
-- Idempotent: parcels and cases are upserts on their natural keys, and the buildings of each parcel
-- are replaced as a whole. Nothing is computed here: every figure of expected_result was produced by
-- packages/motor-valuacion (ADR-09 rule 3).
\set ON_ERROR_STOP 1
SET client_min_messages = warning;
\set parcels_json `cat data/synthetic/2027/parcels.json`
\set results_json `cat data/synthetic/2027/expected_results.json`
BEGIN;
SET LOCAL ROLE :"role";

SELECT (SELECT id FROM catalog.value_table_edition WHERE jurisdiction = 'MX-MEX' AND year = 2027) AS edition_id \gset
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM catalog.value_table_edition WHERE jurisdiction = 'MX-MEX' AND year = 2027) THEN
        RAISE EXCEPTION 'edition MX-MEX 2027 is not loaded: run data-pipeline/load_catalogs.py first';
    END IF;
END $$;

CREATE TEMP TABLE stage_parcel ON COMMIT DROP AS
SELECT p.ordinality AS ord, p.value AS parcel
FROM jsonb_array_elements(:'parcels_json'::jsonb -> 'parcels') WITH ORDINALITY AS p;

CREATE TEMP TABLE stage_result ON COMMIT DROP AS
SELECT r.value ->> 'synthetic_key' AS synthetic_key, r.value AS result
FROM jsonb_array_elements(:'results_json'::jsonb -> 'results') AS r;

-- 1. Parcels. The municipality is found by its cadastral code; the zone foreign key of 0002 refuses
-- a zone the tables do not publish.
INSERT INTO synthetic.parcel (
    synthetic_key, edition_id, municipality_id, zone_code, block_code,
    main_access_street, band_code, new_block_containing_area,
    block_position, shape, frontage_m, depth_m, area_m2, inscribed_area_m2, slope_height_m, usable_area_m2,
    educational_note)
SELECT s.parcel ->> 'synthetic_key',
       :'edition_id'::uuid,
       m.id,
       s.parcel -> 'location' ->> 'zone',
       s.parcel -> 'location' ->> 'block',
       s.parcel -> 'location' ->> 'main_access_street',
       s.parcel -> 'location' ->> 'band_code',
       s.parcel -> 'location' ->> 'new_block_containing_area',
       s.parcel -> 'land' ->> 'position',
       s.parcel -> 'land' ->> 'shape',
       (s.parcel -> 'land' ->> 'frontage_m')::numeric,
       (s.parcel -> 'land' ->> 'depth_m')::numeric,
       (s.parcel -> 'land' ->> 'area_m2')::numeric,
       (s.parcel -> 'land' ->> 'inscribed_area_m2')::numeric,
       (s.parcel -> 'land' ->> 'slope_height_m')::numeric,
       (s.parcel -> 'land' ->> 'usable_area_m2')::numeric,
       s.parcel ->> 'educational_note'
FROM stage_parcel s
JOIN catalog.municipality m
  ON m.jurisdiction = 'MX-MEX' AND m.cadastral_code = s.parcel -> 'location' ->> 'municipality_code'
ON CONFLICT (synthetic_key) DO UPDATE
    SET edition_id = EXCLUDED.edition_id, municipality_id = EXCLUDED.municipality_id,
        zone_code = EXCLUDED.zone_code, block_code = EXCLUDED.block_code,
        main_access_street = EXCLUDED.main_access_street, band_code = EXCLUDED.band_code,
        new_block_containing_area = EXCLUDED.new_block_containing_area,
        block_position = EXCLUDED.block_position, shape = EXCLUDED.shape,
        frontage_m = EXCLUDED.frontage_m, depth_m = EXCLUDED.depth_m, area_m2 = EXCLUDED.area_m2,
        inscribed_area_m2 = EXCLUDED.inscribed_area_m2, slope_height_m = EXCLUDED.slope_height_m,
        usable_area_m2 = EXCLUDED.usable_area_m2, educational_note = EXCLUDED.educational_note;

-- 2. Buildings, replaced as a whole for every parcel of the file.
DELETE FROM synthetic.building b
USING synthetic.parcel p, stage_parcel s
WHERE b.parcel_id = p.id AND p.synthetic_key = s.parcel ->> 'synthetic_key';

INSERT INTO synthetic.building (parcel_id, ordinal, typology, unit, quantity, age_years, conservation, levels)
SELECT p.id,
       b.ordinality,
       b.value ->> 'typology',
       b.value ->> 'unit',
       (b.value ->> 'quantity')::numeric,
       (b.value ->> 'age_years')::smallint,
       b.value ->> 'conservation',
       (b.value ->> 'levels')::smallint
FROM stage_parcel s
JOIN synthetic.parcel p ON p.synthetic_key = s.parcel ->> 'synthetic_key'
CROSS JOIN LATERAL jsonb_array_elements(s.parcel -> 'buildings') WITH ORDINALITY AS b;

-- 3. Learning cases: the expected result exactly as the engine wrote it, with its version.
INSERT INTO synthetic.learning_case (kind, parcel_id, edition_id, difficulty, recipe, expected_result, engine_version)
SELECT 'parcel',
       p.id,
       p.edition_id,
       (s.parcel ->> 'difficulty')::smallint,
       s.parcel ->> 'recipe',
       r.result,
       :'results_json'::jsonb ->> 'engine_version'
FROM stage_parcel s
JOIN synthetic.parcel p ON p.synthetic_key = s.parcel ->> 'synthetic_key'
JOIN stage_result r ON r.synthetic_key = s.parcel ->> 'synthetic_key'
ON CONFLICT (parcel_id, kind) DO UPDATE
    SET edition_id = EXCLUDED.edition_id, difficulty = EXCLUDED.difficulty, recipe = EXCLUDED.recipe,
        expected_result = EXCLUDED.expected_result, engine_version = EXCLUDED.engine_version;

-- 4. Controls before commit: every parcel, building and case of the files is in the database.
DO $$
DECLARE
    v_missing int;
BEGIN
    SELECT count(*) INTO v_missing
    FROM stage_parcel s
    LEFT JOIN synthetic.parcel p ON p.synthetic_key = s.parcel ->> 'synthetic_key'
    WHERE p.id IS NULL;
    IF v_missing > 0 THEN
        RAISE EXCEPTION '% parcels were not loaded: unknown municipality or zone', v_missing;
    END IF;

    SELECT count(*) INTO v_missing
    FROM stage_parcel s
    JOIN synthetic.parcel p ON p.synthetic_key = s.parcel ->> 'synthetic_key'
    WHERE jsonb_array_length(s.parcel -> 'buildings')
          <> (SELECT count(*) FROM synthetic.building b WHERE b.parcel_id = p.id);
    IF v_missing > 0 THEN
        RAISE EXCEPTION '% parcels have a different number of buildings than the file', v_missing;
    END IF;

    SELECT count(*) INTO v_missing
    FROM stage_parcel s
    JOIN synthetic.parcel p ON p.synthetic_key = s.parcel ->> 'synthetic_key'
    LEFT JOIN synthetic.learning_case c ON c.parcel_id = p.id AND c.kind = 'parcel'
    WHERE c.id IS NULL;
    IF v_missing > 0 THEN
        RAISE EXCEPTION '% parcels have no expected result', v_missing;
    END IF;
END $$;

COMMIT;
