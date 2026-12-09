-- Tests for the synthetic schema. Run with db/tests/run.sh; everything is rolled back.
\set ON_ERROR_STOP 1
\o /dev/null
BEGIN;
SET LOCAL ROLE :"role";
-- Start from empty catalogs even when the lab already holds loaded data (data-pipeline/load_catalogs.py).
-- TRUNCATE is transactional: the ROLLBACK at the end restores everything.
TRUNCATE catalog.source_document, catalog.value_table_edition, catalog.municipality CASCADE;

CREATE FUNCTION public._test_assert(p_ok boolean, p_label text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    IF p_ok IS NOT TRUE THEN
        RAISE EXCEPTION 'not ok - %', p_label;
    END IF;
    RAISE NOTICE 'ok - %', p_label;
END $$;

CREATE FUNCTION public._test_expect_error(p_sql text, p_sqlstate text, p_label text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    BEGIN
        EXECUTE p_sql;
    EXCEPTION WHEN OTHERS THEN
        IF SQLSTATE = p_sqlstate THEN
            RAISE NOTICE 'ok - %', p_label;
            RETURN;
        END IF;
        RAISE EXCEPTION 'not ok - %: expected SQLSTATE %, got % (%)', p_label, p_sqlstate, SQLSTATE, SQLERRM;
    END;
    RAISE EXCEPTION 'not ok - %: expected SQLSTATE %, but the statement succeeded', p_label, p_sqlstate;
END $$;

-- Fixture: one edition, municipality and zone (test-only names).
INSERT INTO catalog.source_document (kind, title, publisher, published_on)
VALUES ('dataset', 'Test fixture', 'Test', DATE '2026-12-04')
RETURNING id AS doc_id \gset
INSERT INTO catalog.value_table_edition (jurisdiction, year, decree, source_document_id, effective_from)
VALUES ('MX-MEX', 2027, 'Test', :'doc_id', DATE '2027-01-01')
RETURNING id AS edition_id \gset
INSERT INTO catalog.value_table_edition (jurisdiction, year, decree, source_document_id, effective_from)
VALUES ('MX-CMX', 2027, 'Test', :'doc_id', DATE '2027-01-01')
RETURNING id AS other_edition_id \gset
INSERT INTO catalog.municipality (jurisdiction, name) VALUES ('MX-MEX', 'Municipio de prueba')
RETURNING id AS mun_id \gset
INSERT INTO catalog.homogeneous_zone (edition_id, municipality_id, zone_code)
VALUES (:'edition_id', :'mun_id', '01');

INSERT INTO synthetic.parcel (synthetic_key, edition_id, municipality_id, zone_code, block_code, block_position, shape,
                              frontage_m, depth_m, area_m2)
VALUES ('SYN-0001', :'edition_id', :'mun_id', '01', '001', 'intermedio', 'regular', 7, 15, 105)
RETURNING id AS parcel_id \gset

-- 1. Parcel keys can never look like real cadastral keys
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.parcel (synthetic_key, edition_id, municipality_id, zone_code, block_code, block_position, shape, area_m2)
              VALUES ('0000000000', %L, %L, '01', '001', 'intermedio', 'regular', 100)$q$, :'edition_id', :'mun_id'),
    '23514', 'synthetic_key must start with SYN-');

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.parcel (synthetic_key, edition_id, municipality_id, zone_code, block_code, block_position, shape, area_m2)
              VALUES ('syn-0002', %L, %L, '01', '001', 'intermedio', 'regular', 100)$q$, :'edition_id', :'mun_id'),
    '23514', 'synthetic_key prefix is upper case');

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.parcel (synthetic_key, edition_id, municipality_id, zone_code, block_code, block_position, shape, area_m2)
              VALUES ('SYN-0001', %L, %L, '01', '001', 'intermedio', 'regular', 100)$q$, :'edition_id', :'mun_id'),
    '23505', 'synthetic_key is unique');

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.parcel (synthetic_key, edition_id, municipality_id, zone_code, block_code, block_position, shape, area_m2)
              VALUES ('SYN-0003', %L, %L, '01', '001', 'intermedio', 'regular', 0)$q$, :'edition_id', :'mun_id'),
    '23514', 'area_m2 must be > 0');

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.parcel (synthetic_key, edition_id, municipality_id, zone_code, block_code, block_position, shape, area_m2)
              VALUES ('SYN-0004', %L, %L, '99', '001', 'intermedio', 'regular', 100)$q$, :'edition_id', :'mun_id'),
    '23503', 'a parcel belongs to an existing zone');

-- INEGI geostatistical references (0004)
UPDATE synthetic.parcel SET inegi_locality_code = '0001', inegi_ageb_code = '001A', inegi_block_code = '001'
WHERE id = :'parcel_id';
SELECT public._test_assert(true, 'a parcel can carry locality, AGEB and block codes');
SELECT public._test_expect_error(
    format($q$UPDATE synthetic.parcel SET inegi_ageb_code = '001Z' WHERE id = %L$q$, :'parcel_id'),
    '23514', 'AGEB check character is 0-9 or A-P');
SELECT public._test_expect_error(
    format($q$UPDATE synthetic.parcel SET inegi_locality_code = NULL WHERE id = %L$q$, :'parcel_id'),
    '23514', 'an AGEB needs its locality');
SELECT public._test_expect_error(
    format($q$UPDATE synthetic.parcel SET inegi_ageb_code = NULL WHERE id = %L$q$, :'parcel_id'),
    '23514', 'a block needs its AGEB');

-- 2. Buildings
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.building (parcel_id, ordinal, typology, unit, quantity, age_years, conservation, levels)
              VALUES (%L, 1, 'HB2', 'M2', 80, 10, 'bueno', 0)$q$, :'parcel_id'),
    '23514', 'a building has at least one level');

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.building (parcel_id, ordinal, typology, unit, quantity, age_years, conservation, levels)
              VALUES (%L, 1, 'HB2', 'M2', 80, -1, 'bueno', 1)$q$, :'parcel_id'),
    '23514', 'building age cannot be negative');

-- 3. Condominium units and undivided shares
INSERT INTO synthetic.parcel (synthetic_key, edition_id, municipality_id, zone_code, block_code, block_position, shape, area_m2)
VALUES ('SYN-C-0001', :'edition_id', :'mun_id', '01', '001', 'intermedio', 'regular', 600)
RETURNING id AS condo_parcel_id \gset
INSERT INTO synthetic.condominium (parcel_id, regime) VALUES (:'condo_parcel_id', 'Horizontal')
RETURNING id AS condo_id \gset

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.condominium_unit (condominium_id, unit_code, kind, undivided_share_pct)
              VALUES (%L, 'AC-1', 'common_area', 10)$q$, :'condo_id'),
    '23514', 'common areas carry no undivided share');

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.condominium_unit (condominium_id, unit_code, kind)
              VALUES (%L, 'U-9', 'private')$q$, :'condo_id'),
    '23514', 'private units need an undivided share');

-- Valid: three private units (33.33334 + 33.33333 + 33.33333 = 100 %) plus a common area.
INSERT INTO synthetic.condominium_unit (condominium_id, unit_code, kind, undivided_share_pct) VALUES
    (:'condo_id', 'U-1', 'private', 33.33334),
    (:'condo_id', 'U-2', 'private', 33.33333),
    (:'condo_id', 'U-3', 'private', 33.33333);
INSERT INTO synthetic.condominium_unit (condominium_id, unit_code, kind) VALUES (:'condo_id', 'AC-1', 'common_area');
SET CONSTRAINTS ALL IMMEDIATE;
SELECT public._test_assert(true, 'indivisos adding up to exactly 100 % are accepted');
SET CONSTRAINTS ALL DEFERRED;

-- Invalid: indivisos changed so they add up to 99.99999 %. Checked at commit (forced here), then undone.
SAVEPOINT shares_off;
UPDATE synthetic.condominium_unit SET undivided_share_pct = 33.33332 WHERE condominium_id = :'condo_id' AND unit_code = 'U-3';
SELECT public._test_expect_error('SET CONSTRAINTS ALL IMMEDIATE', '23514',
    'indivisos adding up to 99.99999 % are rejected at commit');
ROLLBACK TO SAVEPOINT shares_off;
SET CONSTRAINTS ALL DEFERRED;

SAVEPOINT shares_delete;
DELETE FROM synthetic.condominium_unit WHERE condominium_id = :'condo_id' AND unit_code = 'U-1';
SELECT public._test_expect_error('SET CONSTRAINTS ALL IMMEDIATE', '23514',
    'removing a private unit without redistributing shares is rejected');
ROLLBACK TO SAVEPOINT shares_delete;
SET CONSTRAINTS ALL DEFERRED;

SAVEPOINT condo_delete;
DELETE FROM synthetic.condominium WHERE id = :'condo_id';
SET CONSTRAINTS ALL IMMEDIATE;
SELECT public._test_assert(
    NOT EXISTS (SELECT 1 FROM synthetic.condominium_unit WHERE condominium_id = :'condo_id'),
    'deleting a condominium removes its units without tripping the shares check');
ROLLBACK TO SAVEPOINT condo_delete;
SET CONSTRAINTS ALL DEFERRED;

-- Worked example of the Manual Catastral 2024 (PDF pp. 68-69): 25 units,
-- 20 x 3.47826 % + 5 x 6.08696 % = 100.00000 %. Synthetic keys, same percentages.
INSERT INTO synthetic.parcel (synthetic_key, edition_id, municipality_id, zone_code, block_code, block_position, shape, area_m2)
VALUES ('SYN-C-0002', :'edition_id', :'mun_id', '01', '001', 'intermedio', 'regular', 3194.80)
RETURNING id AS manual_parcel_id \gset
INSERT INTO synthetic.condominium (parcel_id, regime) VALUES (:'manual_parcel_id', 'Mixto')
RETURNING id AS manual_condo_id \gset
INSERT INTO synthetic.condominium_unit (condominium_id, unit_code, kind, undivided_share_pct)
SELECT :'manual_condo_id', format('U-%s', n), 'private', CASE WHEN n <= 20 THEN 3.47826 ELSE 6.08696 END
FROM generate_series(1, 25) AS n;
SET CONSTRAINTS ALL IMMEDIATE;
SELECT public._test_assert(true, 'Manual 2024 example: 20 x 3.47826 + 5 x 6.08696 = 100 % is accepted');
SET CONSTRAINTS ALL DEFERRED;

-- 4. Learning cases
INSERT INTO synthetic.learning_case (kind, parcel_id, edition_id, difficulty, recipe, expected_result, engine_version)
VALUES ('parcel', :'parcel_id', :'edition_id', 1, 'lote-tipo', '{"engine_output": "placeholder"}', '0.1.0');
SELECT public._test_assert(true, 'a learning case links a parcel with its own edition');

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.learning_case (kind, parcel_id, edition_id, difficulty, recipe, expected_result, engine_version)
              VALUES ('parcel', %L, %L, 1, 'lote-tipo', '{}', '0.1.0')$q$, :'manual_parcel_id', :'other_edition_id'),
    '23503', 'a learning case cannot use an edition different from its parcel');

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.learning_case (kind, parcel_id, edition_id, difficulty, recipe, expected_result, engine_version)
              VALUES ('parcel', %L, %L, 1, 'lote-tipo', '{}', 'latest')$q$, :'parcel_id', :'edition_id'),
    '23514', 'engine_version is semver');

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.learning_case (kind, parcel_id, edition_id, difficulty, recipe, expected_result, engine_version)
              VALUES ('parcel', %L, %L, 6, 'lote-tipo', '{}', '0.1.0')$q$, :'parcel_id', :'edition_id'),
    '23514', 'difficulty is between 1 and 5');

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.learning_case (kind, parcel_id, edition_id, difficulty, recipe, edge_case, expected_result, engine_version)
              VALUES ('parcel', %L, %L, 2, 'lote-tipo', 'other', '{}', '0.1.0')$q$, :'parcel_id', :'edition_id'),
    '23514', 'edge_case is boundary or unreported_construction');

-- 5. Inputs of the engine (0011)
SELECT public._test_expect_error(
    format($q$UPDATE synthetic.parcel SET block_code = '7' WHERE id = %L$q$, :'parcel_id'),
    '23514', 'a block code has three digits');
SELECT public._test_expect_error(
    format($q$UPDATE synthetic.parcel SET block_position = 'esquina' WHERE id = %L$q$, :'parcel_id'),
    '23514', 'the position is one of the six of Manual IV.4.1.1 num. 6');
SELECT public._test_expect_error(
    format($q$UPDATE synthetic.parcel SET shape = 'irregular' WHERE id = %L$q$, :'parcel_id'),
    '23514', 'an irregular parcel needs its inscribed area');
SELECT public._test_expect_error(
    format($q$UPDATE synthetic.parcel SET inscribed_area_m2 = 50 WHERE id = %L$q$, :'parcel_id'),
    '23514', 'a regular parcel has no inscribed area');
UPDATE synthetic.parcel SET shape = 'irregular', inscribed_area_m2 = 90 WHERE id = :'parcel_id';
SELECT public._test_assert(true, 'an irregular parcel with its inscribed area is accepted');
SELECT public._test_expect_error(
    format($q$UPDATE synthetic.parcel SET inscribed_area_m2 = 105 WHERE id = %L$q$, :'parcel_id'),
    '23514', 'the inscribed area is smaller than the surface');
UPDATE synthetic.parcel SET usable_area_m2 = 0 WHERE id = :'parcel_id';
SELECT public._test_assert(true, 'a total restriction (usable area zero) is accepted');
SELECT public._test_expect_error(
    format($q$UPDATE synthetic.parcel SET usable_area_m2 = 105 WHERE id = %L$q$, :'parcel_id'),
    '23514', 'the usable area is smaller than the surface');
SELECT public._test_expect_error(
    format($q$UPDATE synthetic.parcel SET band_code = '300' WHERE id = %L$q$, :'parcel_id'),
    '23514', 'a band code needs the street of the main access');
UPDATE synthetic.parcel SET main_access_street = 'CALLE DE PRUEBA', band_code = '300' WHERE id = :'parcel_id';
SELECT public._test_assert(true, 'a band code with its street is accepted');
SELECT public._test_expect_error(
    format($q$UPDATE synthetic.parcel SET new_block_containing_area = '043' WHERE id = %L$q$, :'parcel_id'),
    '23514', 'a new block has no published band (CFEM art. 198 Bis)');
SELECT public._test_expect_error(
    format($q$UPDATE synthetic.parcel SET main_access_street = '  ', band_code = NULL WHERE id = %L$q$, :'parcel_id'),
    '23514', 'the street of the main access is not blank');

INSERT INTO synthetic.building (parcel_id, ordinal, typology, unit, quantity, age_years, conservation, levels)
VALUES (:'parcel_id', 1, 'HB2', 'M2', 80.00, 10, 'normal', 2);
SELECT public._test_assert(true, 'a building with a published typology code is accepted');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.building (parcel_id, ordinal, typology, unit, quantity, age_years, conservation, levels)
              VALUES (%L, 1, 'HC1', 'M2', 10, 1, 'normal', 1)$q$, :'parcel_id'),
    '23505', 'two buildings of a parcel cannot share their order');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.building (parcel_id, ordinal, typology, unit, quantity, age_years, conservation, levels)
              VALUES (%L, 2, 'Habitacional', 'M2', 10, 1, 'normal', 1)$q$, :'parcel_id'),
    '23514', 'the typology is a published code such as HB2');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.building (parcel_id, ordinal, typology, unit, quantity, age_years, conservation, levels)
              VALUES (%L, 2, 'HB2', 'm2', 10, 1, 'normal', 1)$q$, :'parcel_id'),
    '23514', 'the unit is one the tables publish');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.building (parcel_id, ordinal, typology, unit, quantity, age_years, conservation, levels)
              VALUES (%L, 2, 'HB2', 'M2', 10, 1, 'Bueno', 1)$q$, :'parcel_id'),
    '23514', 'the conservation grade is one of the five of RCAT art. 48 fr. II');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.building (parcel_id, ordinal, typology, unit, quantity, age_years, conservation, levels)
              VALUES (%L, 2, 'HB2', 'M2', 0, 1, 'normal', 1)$q$, :'parcel_id'),
    '23514', 'the quantity is greater than zero');

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.learning_case (kind, parcel_id, edition_id, difficulty, recipe, expected_result, engine_version)
              VALUES ('parcel', %L, %L, 1, 'lote-tipo', '{}', '0.1.0')$q$, :'parcel_id', :'edition_id'),
    '23505', 'a parcel has one learning case of each kind');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.learning_case (kind, parcel_id, edition_id, difficulty, recipe, expected_result, engine_version)
              VALUES ('parcel', %L, %L, 1, 'Lote Tipo', '{}', '0.1.0')$q$, :'condo_parcel_id', :'edition_id'),
    '23514', 'a recipe is lower-case words joined by hyphens');

ROLLBACK;
