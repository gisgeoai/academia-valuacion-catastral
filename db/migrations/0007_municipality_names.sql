-- 0007_municipality_names: keep both official spellings of each municipality.
--
-- The catalog loader (data-pipeline/load_catalogs.py) fills municipality from two sources:
--   * art. 28 of the Reglamento del Titulo Quinto del Codigo Financiero: cadastral code and the name
--     as printed there (upper case, no accents);
--   * the INEGI catalog (CPV 2020): INEGI codes and the official name with accents.
-- name holds the INEGI spelling, which is the one people read; regulation_name keeps the regulation's
-- spelling so later extractions (decree headers, regulation text) can be matched against it.

ALTER TABLE catalog.municipality
    ADD COLUMN regulation_name text,
    ADD CONSTRAINT municipality_regulation_name_check
        CHECK (regulation_name IS NULL OR (btrim(regulation_name) <> '' AND regulation_name = upper(regulation_name)));

COMMENT ON COLUMN catalog.municipality.name IS
    'Official name with accents, as in the INEGI catalog (e.g. "Cuautitlán Izcalli").';
COMMENT ON COLUMN catalog.municipality.regulation_name IS
    'Name as printed in art. 28 of the Reglamento del Titulo Quinto (upper case, no accents). One misprint '
    'corrected ("CUAUTITLAN ZCALLI" -> "CUAUTITLAN IZCALLI"); see data/catalogs/2027/README.md.';
COMMENT ON COLUMN catalog.municipality.source_document_id IS
    'Document cited for the cadastral code (art. 28 of the Reglamento). The INEGI codes come from the '
    'CPV 2020 catalog listed in data/catalogs/2027/README.md.';
COMMENT ON COLUMN catalog.municipality.inegi_code IS
    'INEGI municipality code (MUN, 3 digits) within inegi_state_code. Not the cadastral code. '
    'Loaded from the INEGI catalog, never typed by hand.';
