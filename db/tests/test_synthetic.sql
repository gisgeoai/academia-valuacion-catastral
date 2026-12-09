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

-- 3. Condominiums (0002, 0006, 0012)
-- A matrix parcel declares where it is and its TT, never the judgment inputs of a parcel.
INSERT INTO synthetic.parcel (kind, synthetic_key, edition_id, municipality_id, zone_code, block_code, area_m2)
VALUES ('condominium', 'SYN-C-0001', :'edition_id', :'mun_id', '01', '001', 600)
RETURNING id AS condo_parcel_id \gset
SELECT public._test_assert(true, 'a matrix parcel has no position, shape or measures');

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.parcel (kind, synthetic_key, edition_id, municipality_id, zone_code, block_code, block_position, area_m2)
              VALUES ('condominium', 'SYN-C-0009', %L, %L, '01', '001', 'intermedio', 600)$q$, :'edition_id', :'mun_id'),
    '23514', 'a matrix parcel does not declare a position in the block');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.parcel (kind, synthetic_key, edition_id, municipality_id, zone_code, block_code, frontage_m, area_m2)
              VALUES ('condominium', 'SYN-C-0009', %L, %L, '01', '001', 12, 600)$q$, :'edition_id', :'mun_id'),
    '23514', 'a matrix parcel does not declare a frontage');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.parcel (synthetic_key, edition_id, municipality_id, zone_code, block_code, shape, area_m2)
              VALUES ('SYN-0009', %L, %L, '01', '001', 'regular', 100)$q$, :'edition_id', :'mun_id'),
    '23514', 'a parcel still needs its position in the block');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.parcel (kind, synthetic_key, edition_id, municipality_id, zone_code, block_code, area_m2)
              VALUES ('edificio', 'SYN-C-0009', %L, %L, '01', '001', 600)$q$, :'edition_id', :'mun_id'),
    '23514', 'a parcel is a parcel or a matrix parcel');

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.condominium (parcel_id, modality) VALUES (%L, 'horizontal')$q$, :'parcel_id'),
    '23503', 'a condominium stands on a matrix parcel, not on a parcel');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.condominium (parcel_id, modality) VALUES (%L, 'Horizontal')$q$, :'condo_parcel_id'),
    '23514', 'the modality is one of the three of RCAT art. 63');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.condominium (parcel_id, modality, undivided_source) VALUES (%L, 'horizontal', 'notario')$q$, :'condo_parcel_id'),
    '23514', 'declared indivisos come from a memoria descriptiva or an assembly');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.condominium (parcel_id, modality, total_construction_m2) VALUES (%L, 'vertical', 0)$q$, :'condo_parcel_id'),
    '23514', 'a declared CT is greater than zero');

INSERT INTO synthetic.condominium (parcel_id, modality, undivided_source)
VALUES (:'condo_parcel_id', 'horizontal', 'memoria-descriptiva')
RETURNING id AS condo_id \gset

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.condominium_unit (condominium_id, ordinal, unit_code, part, private_land_m2)
              VALUES (%L, 9, 'DEPTO-9', 'vertical', 50)$q$, :'condo_id'),
    '23514', 'a vertical unit has no private land (RCAT art. 63 fr. II)');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.condominium_unit (condominium_id, ordinal, unit_code, part)
              VALUES (%L, 9, 'U-9', 'comun')$q$, :'condo_id'),
    '23514', 'a unit is of the horizontal or the vertical part');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.condominium_unit (condominium_id, ordinal, unit_code, part, undivided_share_pct)
              VALUES (%L, 9, 'U-9', 'horizontal', 100.00001)$q$, :'condo_id'),
    '23514', 'an indiviso is at most 100 %');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.condominium_unit (condominium_id, ordinal, unit_code, part, undivided_share_pct)
              VALUES (%L, 9, 'U-9', 'horizontal', 0)$q$, :'condo_id'),
    '23514', 'an indiviso is above zero');

INSERT INTO synthetic.condominium_unit (condominium_id, ordinal, unit_code, part, private_land_m2, undivided_share_pct) VALUES
    (:'condo_id', 1, 'U-1', 'horizontal', 150, 33.33334),
    (:'condo_id', 2, 'U-2', 'horizontal', 150, 33.33333),
    (:'condo_id', 3, 'U-3', 'horizontal', 150, 33.33333);
SET CONSTRAINTS ALL IMMEDIATE;
SELECT public._test_assert(true, 'indivisos adding up to exactly 100 % are accepted');
SET CONSTRAINTS ALL DEFERRED;

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.condominium_unit (condominium_id, ordinal, unit_code, part) VALUES (%L, 1, 'U-4', 'horizontal')$q$, :'condo_id'),
    '23505', 'two units of a condominium cannot share their order');

-- The database stores the indivisos as the exercise declares them; whether they close is the
-- engine's judgment (migration 0012).
SAVEPOINT shares_as_declared;
UPDATE synthetic.condominium_unit SET undivided_share_pct = 31.33333 WHERE condominium_id = :'condo_id' AND unit_code = 'U-3';
UPDATE synthetic.condominium_unit SET undivided_share_pct = NULL WHERE condominium_id = :'condo_id' AND unit_code = 'U-2';
SET CONSTRAINTS ALL IMMEDIATE;
SELECT public._test_assert(
    (SELECT sum(undivided_share_pct) FROM synthetic.condominium_unit WHERE condominium_id = :'condo_id') = 64.66667,
    'indivisos that do not close, or are missing, are stored as declared');
ROLLBACK TO SAVEPOINT shares_as_declared;
SET CONSTRAINTS ALL DEFERRED;

-- Constructions: private with their unit, common without one.
SELECT id AS unit_1_id FROM synthetic.condominium_unit WHERE condominium_id = :'condo_id' AND unit_code = 'U-1' \gset
SELECT id AS unit_2_id FROM synthetic.condominium_unit WHERE condominium_id = :'condo_id' AND unit_code = 'U-2' \gset
INSERT INTO synthetic.condominium_building (condominium_id, unit_id, ordinal, typology, unit, quantity, age_years, conservation, levels) VALUES
    (:'condo_id', :'unit_1_id', 1, 'HB2', 'M2', 71.11, 13, 'normal', 2),
    (:'condo_id', :'unit_2_id', 1, 'HB2', 'M2', 71.11, 13, 'normal', 2),
    (:'condo_id', NULL,         1, 'EC2', 'ML', 125.33, 10, 'normal', 1);
SELECT public._test_assert(true, 'each unit and the common part keep their own order of constructions');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.condominium_building (condominium_id, unit_id, ordinal, typology, unit, quantity, age_years, conservation, levels)
              VALUES (%L, NULL, 1, 'EA1', 'M2', 30, 5, 'bueno', 1)$q$, :'condo_id'),
    '23505', 'two common constructions cannot share their order');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.condominium_building (condominium_id, unit_id, ordinal, typology, unit, quantity, age_years, conservation, levels)
              VALUES (%L, %L, 2, 'Habitacional', 'M2', 30, 5, 'bueno', 1)$q$, :'condo_id', :'unit_1_id'),
    '23514', 'a construction of a condominium has a published typology code');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.condominium_building (condominium_id, unit_id, ordinal, typology, unit, quantity, age_years, conservation, levels)
              VALUES (%L, %L, 2, 'HB2', 'M2', 0, 5, 'bueno', 1)$q$, :'condo_id', :'unit_1_id'),
    '23514', 'a construction of a condominium has a quantity greater than zero');

-- Worked example of the Manual Catastral 2024 (PDF pp. 68-69): 25 units,
-- 20 x 3.47826 % + 5 x 6.08696 % = 100.00000 %. Synthetic keys, same percentages.
INSERT INTO synthetic.parcel (kind, synthetic_key, edition_id, municipality_id, zone_code, block_code, area_m2)
VALUES ('condominium', 'SYN-C-0002', :'edition_id', :'mun_id', '01', '001', 3194.80)
RETURNING id AS manual_parcel_id \gset
INSERT INTO synthetic.condominium (parcel_id, modality, undivided_source)
VALUES (:'manual_parcel_id', 'mixto', 'memoria-descriptiva')
RETURNING id AS manual_condo_id \gset
INSERT INTO synthetic.condominium_unit (condominium_id, ordinal, unit_code, part, undivided_share_pct)
SELECT :'manual_condo_id', n, format('U-%s', n), CASE WHEN n <= 20 THEN 'vertical' ELSE 'horizontal' END,
       CASE WHEN n <= 20 THEN 3.47826 ELSE 6.08696 END
FROM generate_series(1, 25) AS n;
SET CONSTRAINTS ALL IMMEDIATE;
SELECT public._test_assert(
    (SELECT sum(undivided_share_pct) FROM synthetic.condominium_unit WHERE condominium_id = :'manual_condo_id') = 100,
    'Manual 2024 example: 20 x 3.47826 + 5 x 6.08696 = 100 % is stored exactly');
SET CONSTRAINTS ALL DEFERRED;

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.condominium_building (condominium_id, unit_id, ordinal, typology, unit, quantity, age_years, conservation, levels)
              VALUES (%L, %L, 5, 'HB2', 'M2', 30, 5, 'bueno', 1)$q$, :'manual_condo_id', :'unit_1_id'),
    '23503', 'a private construction belongs to a unit of its own condominium');

SAVEPOINT condo_delete;
DELETE FROM synthetic.condominium WHERE id = :'condo_id';
SELECT public._test_assert(
    NOT EXISTS (SELECT 1 FROM synthetic.condominium_unit WHERE condominium_id = :'condo_id')
    AND NOT EXISTS (SELECT 1 FROM synthetic.condominium_building WHERE condominium_id = :'condo_id'),
    'deleting a condominium removes its units and constructions');
ROLLBACK TO SAVEPOINT condo_delete;

-- 4. Learning cases
INSERT INTO synthetic.learning_case (kind, parcel_id, edition_id, difficulty, recipe, expected_result, engine_version)
VALUES ('parcel', :'parcel_id', :'edition_id', 1, 'lote-tipo', '{"engine_output": "placeholder"}', '0.1.0');
SELECT public._test_assert(true, 'a learning case links a parcel with its own edition');

SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.learning_case (kind, parcel_id, edition_id, difficulty, recipe, expected_result, engine_version)
              VALUES ('condominium', %L, %L, 1, 'mixto-del-manual', '{}', '0.1.0')$q$, :'manual_parcel_id', :'other_edition_id'),
    '23503', 'a learning case cannot use an edition different from its parcel');
SELECT public._test_expect_error(
    format($q$INSERT INTO synthetic.learning_case (kind, parcel_id, edition_id, difficulty, recipe, expected_result, engine_version)
              VALUES ('parcel', %L, %L, 1, 'mixto-del-manual', '{}', '0.1.0')$q$, :'manual_parcel_id', :'edition_id'),
    '23503', 'the kind of a learning case is the kind of its parcel');
INSERT INTO synthetic.learning_case (kind, parcel_id, edition_id, difficulty, recipe, expected_result, engine_version)
VALUES ('condominium', :'manual_parcel_id', :'edition_id', 3, 'mixto-del-manual', '{"outcome": "ok"}', '0.1.0');
SELECT public._test_assert(true, 'a condominium learning case links its matrix parcel');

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
              VALUES ('condominium', %L, %L, 1, 'Lote Tipo', '{}', '0.1.0')$q$, :'condo_parcel_id', :'edition_id'),
    '23514', 'a recipe is lower-case words joined by hyphens');

ROLLBACK;
