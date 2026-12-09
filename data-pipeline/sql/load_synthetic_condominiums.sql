-- Load the synthetic condominiums of 2027 and their expected results in one transaction.
-- Run it through data-pipeline/load_synthetic_condominiums.py: that script validates both files
-- first, sets :role and runs psql from the repository root, so the paths below resolve.
-- Idempotent: matrix parcels, condominiums and cases are upserts on their natural keys, and the units
-- and constructions of each condominium are replaced as a whole. Nothing is computed here: every
-- figure of expected_result was produced by packages/motor-valuacion (ADR-09 rule 3), and the
-- indivisos are stored as the exercise declares them (migration 0012).
\set ON_ERROR_STOP 1
SET client_min_messages = warning;
\set condominiums_json `cat data/synthetic/2027/condominiums.json`
\set results_json `cat data/synthetic/2027/expected_condominium_results.json`
BEGIN;
SET LOCAL ROLE :"role";

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM catalog.value_table_edition WHERE jurisdiction = 'MX-MEX' AND year = 2027) THEN
        RAISE EXCEPTION 'edition MX-MEX 2027 is not loaded: run data-pipeline/load_catalogs.py first';
    END IF;
END $$;
SELECT (SELECT id FROM catalog.value_table_edition WHERE jurisdiction = 'MX-MEX' AND year = 2027) AS edition_id \gset

CREATE TEMP TABLE stage_condominium ON COMMIT DROP AS
SELECT c.ordinality AS ord, c.value AS condominium
FROM jsonb_array_elements(:'condominiums_json'::jsonb -> 'condominiums') WITH ORDINALITY AS c;

CREATE TEMP TABLE stage_result ON COMMIT DROP AS
SELECT r.value ->> 'synthetic_key' AS synthetic_key, r.value AS result
FROM jsonb_array_elements(:'results_json'::jsonb -> 'results') AS r;

-- 1. Matrix parcels: where the condominium is and its TT. The zone foreign key of 0002 refuses a
-- zone the tables do not publish.
INSERT INTO synthetic.parcel (
    kind, synthetic_key, edition_id, municipality_id, zone_code, block_code,
    main_access_street, band_code, new_block_containing_area, area_m2, educational_note)
SELECT 'condominium',
       s.condominium ->> 'synthetic_key',
       :'edition_id'::uuid,
       m.id,
       s.condominium -> 'location' ->> 'zone',
       s.condominium -> 'location' ->> 'block',
       s.condominium -> 'location' ->> 'main_access_street',
       s.condominium -> 'location' ->> 'band_code',
       s.condominium -> 'location' ->> 'new_block_containing_area',
       (s.condominium ->> 'land_area_m2')::numeric,
       s.condominium ->> 'educational_note'
FROM stage_condominium s
JOIN catalog.municipality m
  ON m.jurisdiction = 'MX-MEX' AND m.cadastral_code = s.condominium -> 'location' ->> 'municipality_code'
ON CONFLICT (synthetic_key) DO UPDATE
    SET kind = EXCLUDED.kind, edition_id = EXCLUDED.edition_id, municipality_id = EXCLUDED.municipality_id,
        zone_code = EXCLUDED.zone_code, block_code = EXCLUDED.block_code,
        main_access_street = EXCLUDED.main_access_street, band_code = EXCLUDED.band_code,
        new_block_containing_area = EXCLUDED.new_block_containing_area,
        area_m2 = EXCLUDED.area_m2, educational_note = EXCLUDED.educational_note;

CREATE TEMP TABLE stage_matrix ON COMMIT DROP AS
SELECT s.ord, s.condominium, p.id AS parcel_id, p.edition_id
FROM stage_condominium s
JOIN synthetic.parcel p ON p.synthetic_key = s.condominium ->> 'synthetic_key' AND p.kind = 'condominium';

-- 2. Condominiums.
INSERT INTO synthetic.condominium (parcel_id, modality, total_construction_m2, undivided_source)
SELECT x.parcel_id,
       x.condominium ->> 'modality',
       (x.condominium ->> 'total_construction_m2')::numeric,
       x.condominium ->> 'undivided_source'
FROM stage_matrix x
ON CONFLICT (parcel_id) DO UPDATE
    SET modality = EXCLUDED.modality, total_construction_m2 = EXCLUDED.total_construction_m2,
        undivided_source = EXCLUDED.undivided_source;

-- 3. Units and constructions, replaced as a whole (the constructions go with their units and their
-- condominium through ON DELETE CASCADE).
DELETE FROM synthetic.condominium_building b
USING synthetic.condominium c, stage_matrix x
WHERE b.condominium_id = c.id AND c.parcel_id = x.parcel_id;
DELETE FROM synthetic.condominium_unit u
USING synthetic.condominium c, stage_matrix x
WHERE u.condominium_id = c.id AND c.parcel_id = x.parcel_id;

INSERT INTO synthetic.condominium_unit (condominium_id, ordinal, unit_code, part, private_land_m2, undivided_share_pct)
SELECT c.id,
       u.ordinality,
       u.value ->> 'unit_code',
       u.value ->> 'part',
       (u.value ->> 'private_land_m2')::numeric,
       (u.value ->> 'undivided_share_pct')::numeric
FROM stage_matrix x
JOIN synthetic.condominium c ON c.parcel_id = x.parcel_id
CROSS JOIN LATERAL jsonb_array_elements(x.condominium -> 'units') WITH ORDINALITY AS u;

-- Private constructions, in the order of their unit.
INSERT INTO synthetic.condominium_building (
    condominium_id, unit_id, ordinal, typology, unit, quantity, age_years, conservation, levels)
SELECT c.id, cu.id, b.ordinality,
       b.value ->> 'typology', b.value ->> 'unit', (b.value ->> 'quantity')::numeric,
       (b.value ->> 'age_years')::smallint, b.value ->> 'conservation', (b.value ->> 'levels')::smallint
FROM stage_matrix x
JOIN synthetic.condominium c ON c.parcel_id = x.parcel_id
CROSS JOIN LATERAL jsonb_array_elements(x.condominium -> 'units') WITH ORDINALITY AS u
JOIN synthetic.condominium_unit cu ON cu.condominium_id = c.id AND cu.ordinal = u.ordinality
CROSS JOIN LATERAL jsonb_array_elements(u.value -> 'buildings') WITH ORDINALITY AS b;

-- Common constructions: declared whole, without a unit.
INSERT INTO synthetic.condominium_building (
    condominium_id, unit_id, ordinal, typology, unit, quantity, age_years, conservation, levels)
SELECT c.id, NULL, b.ordinality,
       b.value ->> 'typology', b.value ->> 'unit', (b.value ->> 'quantity')::numeric,
       (b.value ->> 'age_years')::smallint, b.value ->> 'conservation', (b.value ->> 'levels')::smallint
FROM stage_matrix x
JOIN synthetic.condominium c ON c.parcel_id = x.parcel_id
CROSS JOIN LATERAL jsonb_array_elements(x.condominium -> 'common_buildings') WITH ORDINALITY AS b;

-- 4. Learning cases: the expected result exactly as the engine wrote it, with its version.
INSERT INTO synthetic.learning_case (kind, parcel_id, edition_id, difficulty, recipe, expected_result, engine_version)
SELECT 'condominium',
       x.parcel_id,
       x.edition_id,
       (x.condominium ->> 'difficulty')::smallint,
       x.condominium ->> 'recipe',
       r.result,
       :'results_json'::jsonb ->> 'engine_version'
FROM stage_matrix x
JOIN stage_result r ON r.synthetic_key = x.condominium ->> 'synthetic_key'
ON CONFLICT (parcel_id, kind) DO UPDATE
    SET edition_id = EXCLUDED.edition_id, difficulty = EXCLUDED.difficulty, recipe = EXCLUDED.recipe,
        expected_result = EXCLUDED.expected_result, engine_version = EXCLUDED.engine_version;

-- 5. Controls before commit: every condominium, unit, construction and case of the files is here.
DO $$
DECLARE
    v_missing int;
BEGIN
    SELECT count(*) INTO v_missing
    FROM stage_condominium s
    LEFT JOIN stage_matrix x ON x.ord = s.ord
    WHERE x.parcel_id IS NULL;
    IF v_missing > 0 THEN
        RAISE EXCEPTION '% condominiums were not loaded: unknown municipality or zone, or the key is a parcel', v_missing;
    END IF;

    SELECT count(*) INTO v_missing
    FROM stage_matrix x
    JOIN synthetic.condominium c ON c.parcel_id = x.parcel_id
    WHERE jsonb_array_length(x.condominium -> 'units')
              <> (SELECT count(*) FROM synthetic.condominium_unit u WHERE u.condominium_id = c.id)
       OR jsonb_array_length(x.condominium -> 'common_buildings')
              <> (SELECT count(*) FROM synthetic.condominium_building b
                  WHERE b.condominium_id = c.id AND b.unit_id IS NULL)
       OR (SELECT coalesce(sum(jsonb_array_length(u.value -> 'buildings')), 0)
           FROM jsonb_array_elements(x.condominium -> 'units') AS u)
              <> (SELECT count(*) FROM synthetic.condominium_building b
                  WHERE b.condominium_id = c.id AND b.unit_id IS NOT NULL);
    IF v_missing > 0 THEN
        RAISE EXCEPTION '% condominiums have a different number of units or constructions than the file', v_missing;
    END IF;

    SELECT count(*) INTO v_missing
    FROM stage_matrix x
    LEFT JOIN synthetic.learning_case l ON l.parcel_id = x.parcel_id AND l.kind = 'condominium'
    WHERE l.id IS NULL;
    IF v_missing > 0 THEN
        RAISE EXCEPTION '% condominiums have no expected result', v_missing;
    END IF;
END $$;

COMMIT;
