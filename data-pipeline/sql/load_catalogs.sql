-- Load the 2027 catalogs from data/catalogs/2027 in one transaction.
-- Run it through data-pipeline/load_catalogs.py: that script validates the files first (layer V1),
-- sets :role and runs psql from the repository root, so the \copy paths below resolve.
-- Idempotent: every insert is an upsert on the table's natural key.
\set ON_ERROR_STOP 1
SET client_min_messages = warning;
BEGIN;
SET LOCAL ROLE :"role";

CREATE TEMP TABLE stage_construction (
    code text, category text, unit text, value_2027 text, source_page text
) ON COMMIT DROP;
CREATE TEMP TABLE stage_municipality (
    cadastral_code text, name_reglamento text, inegi_state_code text, inegi_code text, name_inegi text
) ON COMMIT DROP;
\copy stage_construction FROM 'data/catalogs/2027/construction_unit_values.csv' WITH (FORMAT csv, HEADER match)
\copy stage_municipality FROM 'data/catalogs/2027/municipalities.csv' WITH (FORMAT csv, HEADER match)

-- Source documents, identified by the sha256 of the exact PDF used (see data/catalogs/2027/README.md).
INSERT INTO catalog.source_document (kind, title, publisher, published_on, sha256, url)
VALUES ('gazette',
        'Decreto 386: Tablas de valores unitarios de suelo y construcciones 2027 '
        '(Gaceta del Gobierno, 02-12-2026, Seccion Segunda, Tomo CCXXII No. 101)',
        'Gobierno del Estado de Mexico', DATE '2026-12-02',
        '98dffb1573047381dc3d97af5fe51c31753f12ab29d96d4d52accffe90189292',
        'https://legislacion.edomex.gob.mx/sites/legislacion.edomex.gob.mx/files/files/pdf/gct/2026/dic022.pdf')
ON CONFLICT (sha256) DO UPDATE
    SET title = EXCLUDED.title, publisher = EXCLUDED.publisher, published_on = EXCLUDED.published_on,
        url = EXCLUDED.url
RETURNING id AS decree_doc_id \gset

INSERT INTO catalog.source_document (kind, title, publisher, published_on, sha256, url)
VALUES ('regulation',
        'Reglamento del Titulo Quinto del Codigo Financiero del Estado de Mexico y Municipios, art. 28 '
        '(Gaceta del Gobierno, 01-01-2009; ultima reforma 17-03-2023)',
        'Gobierno del Estado de Mexico', DATE '2009-01-01',
        '9148c922329ff4f7309462bdd4ed6a17e6fde18a607b690f241b66c47eeb346d',
        'https://legislacion.edomex.gob.mx/sites/legislacion.edomex.gob.mx/files/files/pdf/rgl/vig/rglvig117.pdf')
ON CONFLICT (sha256) DO UPDATE
    SET title = EXCLUDED.title, publisher = EXCLUDED.publisher, published_on = EXCLUDED.published_on,
        url = EXCLUDED.url
RETURNING id AS regulation_doc_id \gset

-- The edition is created as 'draft' and stays there: only data-pipeline/promote_edition.py moves it to
-- 'validated' (V1-V5 with no differences) or 'in_force' (from 1 January, CFEM art. 195).
INSERT INTO catalog.value_table_edition (jurisdiction, year, decree, source_document_id, effective_from)
VALUES ('MX-MEX', 2027, 'Decreto 386', :'decree_doc_id'::uuid, DATE '2027-01-01')
ON CONFLICT (jurisdiction, year) DO UPDATE
    SET decree = EXCLUDED.decree, source_document_id = EXCLUDED.source_document_id
RETURNING id AS edition_id \gset

INSERT INTO catalog.construction_unit_value (edition_id, code, category, unit, value_per_unit, source_page)
SELECT :'edition_id'::uuid, code, category, unit, value_2027::numeric(14,2), source_page::integer
FROM stage_construction
ON CONFLICT (edition_id, code) DO UPDATE
    SET category = EXCLUDED.category, unit = EXCLUDED.unit,
        value_per_unit = EXCLUDED.value_per_unit, source_page = EXCLUDED.source_page;

INSERT INTO catalog.municipality
    (jurisdiction, name, regulation_name, cadastral_code, inegi_state_code, inegi_code, source_document_id)
SELECT 'MX-MEX', name_inegi, name_reglamento, cadastral_code, inegi_state_code, inegi_code,
       :'regulation_doc_id'::uuid
FROM stage_municipality
ON CONFLICT (jurisdiction, cadastral_code) DO UPDATE
    SET name = EXCLUDED.name, regulation_name = EXCLUDED.regulation_name,
        inegi_state_code = EXCLUDED.inegi_state_code, inegi_code = EXCLUDED.inegi_code,
        source_document_id = EXCLUDED.source_document_id;

-- Post-load checks against figures verified by hand in the PDFs. Any failure rolls everything back.
DO $$
DECLARE
    v_edition uuid := (SELECT id FROM catalog.value_table_edition WHERE jurisdiction = 'MX-MEX' AND year = 2027);
BEGIN
    IF (SELECT count(*) FROM catalog.construction_unit_value WHERE edition_id = v_edition) <> 119 THEN
        RAISE EXCEPTION 'expected 119 construction unit values for MX-MEX 2027';
    END IF;
    IF (SELECT count(*) FROM catalog.municipality WHERE jurisdiction = 'MX-MEX' AND cadastral_code IS NOT NULL) <> 125 THEN
        RAISE EXCEPTION 'expected 125 municipalities with a cadastral code';
    END IF;
    IF EXISTS (SELECT 1 FROM catalog.value_table_edition e
               JOIN catalog.source_document d ON d.id = e.source_document_id
               WHERE e.id = v_edition AND d.url IS NULL) THEN
        RAISE EXCEPTION 'the 2027 source document has no url';
    END IF;
    -- Control values: Decree 386, PDF pp. 722 and 724 (EN1 checked by hand by the maintainer).
    IF NOT EXISTS (SELECT 1 FROM catalog.construction_unit_value WHERE edition_id = v_edition
                   AND code = 'HB3' AND unit = 'M2' AND value_per_unit = 6302.00 AND source_page = 722)
       OR NOT EXISTS (SELECT 1 FROM catalog.construction_unit_value WHERE edition_id = v_edition
                   AND code = 'EB1' AND unit = 'ML' AND value_per_unit = 435.00 AND source_page = 724)
       OR NOT EXISTS (SELECT 1 FROM catalog.construction_unit_value WHERE edition_id = v_edition
                   AND code = 'EN1' AND unit = 'M2' AND value_per_unit = 5835.00 AND source_page = 724) THEN
        RAISE EXCEPTION 'construction control values do not match Decree 386';
    END IF;
    -- Control codes: art. 28 of the Reglamento vs INEGI (Toluca 101 / 106; Cuautitlan Izcalli 121 / 121).
    IF NOT EXISTS (SELECT 1 FROM catalog.municipality WHERE jurisdiction = 'MX-MEX'
                   AND cadastral_code = '101' AND inegi_code = '106' AND name = 'Toluca')
       OR NOT EXISTS (SELECT 1 FROM catalog.municipality WHERE jurisdiction = 'MX-MEX'
                   AND cadastral_code = '121' AND inegi_code = '121' AND regulation_name = 'CUAUTITLAN IZCALLI') THEN
        RAISE EXCEPTION 'municipality control codes do not match art. 28 / INEGI';
    END IF;
END $$;

COMMIT;

SELECT 'construction_unit_value' AS catalog, count(*) AS rows
FROM catalog.construction_unit_value c
JOIN catalog.value_table_edition e ON e.id = c.edition_id
WHERE e.jurisdiction = 'MX-MEX' AND e.year = 2027
UNION ALL
SELECT 'municipality', count(*) FROM catalog.municipality WHERE jurisdiction = 'MX-MEX';
