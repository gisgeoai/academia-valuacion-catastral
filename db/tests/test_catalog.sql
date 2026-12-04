-- Tests for the catalog schema. Run with db/tests/run.sh; everything is rolled back.
\set ON_ERROR_STOP 1
\o /dev/null
BEGIN;
SET LOCAL ROLE :"role";

-- Helpers (dropped by the final ROLLBACK).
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

-- Fixture: Decree 386 (Gaceta del Gobierno, 2026-12-02) and the control record from page 3,
-- stored exactly as published (data-pipeline/protocolo_validacion.md, section 5).
INSERT INTO catalog.source_document (kind, title, publisher, published_on, url)
VALUES ('gazette', 'Decreto 386', 'Gaceta del Gobierno del Estado de México', DATE '2026-12-02',
        'https://legislacion.edomex.gob.mx/sites/legislacion.edomex.gob.mx/files/files/pdf/gct/2026/dic022.pdf')
RETURNING id AS doc_id \gset

INSERT INTO catalog.value_table_edition (jurisdiction, year, decree, source_document_id, effective_from)
VALUES ('MX-MEX', 2027, 'Decreto 386', :'doc_id', DATE '2027-01-01')
RETURNING id AS edition_id \gset

INSERT INTO catalog.municipality (jurisdiction, name, source_document_id)
VALUES ('MX-MEX', 'Cuautitlán', :'doc_id')
RETURNING id AS mun_id \gset

INSERT INTO catalog.homogeneous_zone (edition_id, municipality_id, zone_code)
VALUES (:'edition_id', :'mun_id', '01'), (:'edition_id', :'mun_id', '02');

INSERT INTO catalog.homogeneous_area
    (edition_id, municipality_id, zone_code, cod, area_type, frontage_m, depth_m, lot_area_m2, value_per_m2, source_page)
VALUES (:'edition_id', :'mun_id', '01', '004', 'H', 7, 15, 105, 3263.00, 3)
RETURNING id AS area_id \gset

-- 1. Identifiers
SELECT public._test_assert(uuid_extract_version(:'doc_id'::uuid) = 7, 'ids default to uuidv7');

-- 2. Control record reads back exactly as published
SELECT public._test_assert(
    (SELECT (a.area_type, a.frontage_m, a.depth_m, a.lot_area_m2, a.value_per_m2, a.source_page)
            = ('H'::text, 7.00::numeric, 15.00::numeric, 105.00::numeric, 3263.00::numeric, 3)
     FROM catalog.homogeneous_area a
     JOIN catalog.municipality m ON m.id = a.municipality_id
     JOIN catalog.value_table_edition e ON e.id = a.edition_id
     WHERE m.name = 'Cuautitlán' AND a.zone_code = '01' AND a.cod = '004' AND e.year = 2027),
    'control record Cuautitlan 01/004: H, 7, 15, 105, 3263.00, page 3');

INSERT INTO catalog.homogeneous_area_block (homogeneous_area_id, block_code) VALUES (:'area_id', '001');
SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.homogeneous_area_block VALUES (%L, '001')$q$, :'area_id'),
    '23505', 'a block is listed once per area');

-- 3. Published values must be positive and well formed
SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.homogeneous_area (edition_id, municipality_id, zone_code, cod, area_type,
              frontage_m, depth_m, lot_area_m2, value_per_m2, source_page)
              VALUES (%L, %L, '01', '005', 'H', 7, 15, 105, 0, 3)$q$, :'edition_id', :'mun_id'),
    '23514', 'value_per_m2 must be > 0');

SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.homogeneous_area (edition_id, municipality_id, zone_code, cod, area_type,
              frontage_m, depth_m, lot_area_m2, value_per_m2, source_page)
              VALUES (%L, %L, '01', '05', 'H', 7, 15, 105, 100, 3)$q$, :'edition_id', :'mun_id'),
    '23514', 'cod has exactly 3 digits');

SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.homogeneous_zone (edition_id, municipality_id, zone_code)
              VALUES (%L, %L, '1')$q$, :'edition_id', :'mun_id'),
    '23514', 'zone_code has exactly 2 digits');

SELECT public._test_expect_error(
    $q$INSERT INTO catalog.source_document (kind, title, publisher, published_on, url)
       VALUES ('gazette', 'X', 'Y', DATE '2026-01-01', 'http://insecure.example')$q$,
    '23514', 'source url must use https');

SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.municipality (jurisdiction, name) VALUES ('MEX', 'Otro')$q$),
    '23514', 'jurisdiction uses ISO 3166-2 (MX-XXX)');

-- 4. Relationships and uniqueness (V4)
SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.homogeneous_area (edition_id, municipality_id, zone_code, cod, area_type,
              frontage_m, depth_m, lot_area_m2, value_per_m2, source_page)
              VALUES (%L, %L, '99', '006', 'H', 7, 15, 105, 100, 3)$q$, :'edition_id', :'mun_id'),
    '23503', 'an area needs an existing zone of the same edition and municipality');

SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.homogeneous_area (edition_id, municipality_id, zone_code, cod, area_type,
              frontage_m, depth_m, lot_area_m2, value_per_m2, source_page)
              VALUES (%L, %L, '02', '004', 'H', 8, 16, 128, 100, 3)$q$, :'edition_id', :'mun_id'),
    '23505', 'cod is unique per municipality even across zones (V4)');

INSERT INTO catalog.value_band (edition_id, municipality_id, zone_code, street_name, cod, value_per_m2, source_page)
VALUES (:'edition_id', :'mun_id', '01', 'Avenida de prueba', '004', 4000.00, 3);
SELECT public._test_assert(true, 'a value band may reuse a cod of a homogeneous area (different record type)');

-- 5. Validity periods never overlap
SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.value_table_edition (jurisdiction, year, decree, source_document_id, effective_from)
              VALUES ('MX-MEX', 2028, 'Otro', %L, DATE '2027-06-01')$q$, :'doc_id'),
    '23P01', 'editions of one jurisdiction cannot overlap');

SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.value_table_edition (jurisdiction, year, decree, source_document_id,
              effective_from, effective_to)
              VALUES ('MX-MEX', 2029, 'Otro', %L, DATE '2029-01-01', DATE '2029-01-01')$q$, :'doc_id'),
    '23514', 'effective_to must be after effective_from');

UPDATE catalog.value_table_edition SET effective_to = DATE '2028-01-01' WHERE id = :'edition_id';
INSERT INTO catalog.value_table_edition (jurisdiction, year, decree, source_document_id, effective_from)
VALUES ('MX-MEX', 2028, 'Siguiente', :'doc_id', DATE '2028-01-01');
SELECT public._test_assert(true, 'a new edition fits once the previous one is closed');

INSERT INTO catalog.value_table_edition (jurisdiction, year, decree, source_document_id, effective_from)
VALUES ('MX-CMX', 2027, 'Otro estado', :'doc_id', DATE '2027-01-01');
SELECT public._test_assert(true, 'other jurisdictions have their own periods');

-- 6. Adjustment factors
INSERT INTO catalog.adjustment_factor (jurisdiction, kind, version, source_document_id, manual_section,
                                       definition, effective_from)
VALUES ('MX-MEX', 'frontage', 'test-1', :'doc_id', 'test', '{"table": []}', DATE '2027-01-01');

SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.adjustment_factor (jurisdiction, kind, version, source_document_id,
              manual_section, definition, effective_from)
              VALUES ('MX-MEX', 'frontage', 'test-2', %L, 'test', '{}', DATE '2027-03-01')$q$, :'doc_id'),
    '23P01', 'factor versions of one kind cannot overlap');

SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.adjustment_factor (jurisdiction, kind, version, source_document_id,
              manual_section, definition, effective_from)
              VALUES ('MX-MEX', 'depth', 'test-1', %L, 'test', '[1, 2]', DATE '2027-01-01')$q$, :'doc_id'),
    '23514', 'factor definition is a JSON object');

-- 7. Validation runs
SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.validation_run (edition_id, check_code, passed, pipeline_version)
              VALUES (%L, 'V9', true, '0.1.0')$q$, :'edition_id'),
    '23514', 'check_code is one of V1-V5');

ROLLBACK;
