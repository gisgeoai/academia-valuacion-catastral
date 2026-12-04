-- Tests for catalog.construction_unit_value (0005). Run with db/tests/run.sh; everything is rolled back.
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

INSERT INTO catalog.source_document (kind, title, publisher, published_on)
VALUES ('gazette', 'Decreto 386', 'Gaceta del Gobierno del Estado de México', DATE '2026-12-02')
RETURNING id AS doc_id \gset
INSERT INTO catalog.value_table_edition (jurisdiction, year, decree, source_document_id, effective_from)
VALUES ('MX-MEX', 2027, 'Decreto 386', :'doc_id', DATE '2027-01-01')
RETURNING id AS edition_id \gset

-- Control rows as published in Decree 386 (PDF pages 722 and 724).
INSERT INTO catalog.construction_unit_value (edition_id, code, use_name, class_name, category, unit, value_per_unit, source_page)
VALUES (:'edition_id', 'HB3', 'HABITACIONAL', 'ECONOMICA', 'ALTA', 'M2', 6302.00, 722),
       (:'edition_id', 'EB1', NULL, NULL, 'BAJA (Malla o similar)', 'ML', 435.00, 724);

SELECT public._test_assert(
    (SELECT (unit, value_per_unit, source_page) = ('M2'::text, 6302.00::numeric, 722)
     FROM catalog.construction_unit_value WHERE edition_id = :'edition_id' AND code = 'HB3'),
    'control row HB3: M2, 6302.00, page 722');
SELECT public._test_assert(
    (SELECT unit = 'ML' FROM catalog.construction_unit_value WHERE edition_id = :'edition_id' AND code = 'EB1'),
    'linear units are kept (EB1 in ML)');

SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.construction_unit_value (edition_id, code, category, unit, value_per_unit, source_page)
              VALUES (%L, 'HB5', 'ALTA', 'M2', 100, 722)$q$, :'edition_id'),
    '23514', 'category digit is 1-4');
SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.construction_unit_value (edition_id, code, category, unit, value_per_unit, source_page)
              VALUES (%L, 'XB1', 'BAJA', 'M2', 100, 722)$q$, :'edition_id'),
    '23514', 'use letter is H, C, I, Q or E');
SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.construction_unit_value (edition_id, code, category, unit, value_per_unit, source_page)
              VALUES (%L, 'HB1', 'BAJA', 'PZA', 100, 722)$q$, :'edition_id'),
    '23514', 'unit is M2, ML, M3, KG or TON');
SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.construction_unit_value (edition_id, code, category, unit, value_per_unit, source_page)
              VALUES (%L, 'HB1', 'BAJA', 'M2', 0, 722)$q$, :'edition_id'),
    '23514', 'value_per_unit must be > 0');
SELECT public._test_expect_error(
    format($q$INSERT INTO catalog.construction_unit_value (edition_id, code, category, unit, value_per_unit, source_page)
              VALUES (%L, 'HB3', 'ALTA', 'M2', 1, 722)$q$, :'edition_id'),
    '23505', 'one value per typology and edition');

ROLLBACK;
