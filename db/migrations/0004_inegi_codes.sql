-- 0004_inegi_codes: keep INEGI geostatistical codes next to the state cadastral codes, for
-- integration with federal systems and regulations.
-- Formats from the INEGI data dictionary of the Censo de Poblacion y Vivienda 2020
-- (AGEB y manzana urbana, 3rd edition; https://www.inegi.org.mx/programas/ccpv/2020/):
--   ENTIDAD 2 digits (00-32), MUN 3 digits, LOC 4 digits, AGEB 3 digits + one character 0-9 or A-P,
--   MZA 3 digits.
-- The state cadastral codes (Manual Catastral 2024) remain unchanged: both systems coexist.

ALTER TABLE catalog.municipality
    ADD COLUMN inegi_state_code text,
    ADD CONSTRAINT municipality_inegi_state_code_check CHECK (inegi_state_code ~ '^[0-9]{2}$'),
    -- An INEGI municipality code only makes sense together with its state code.
    ADD CONSTRAINT municipality_inegi_pair_check
        CHECK ((inegi_code IS NULL) = (inegi_state_code IS NULL)),
    ADD CONSTRAINT municipality_inegi_key UNIQUE (inegi_state_code, inegi_code);
COMMENT ON COLUMN catalog.municipality.inegi_state_code IS
    'INEGI state code (ENTIDAD, 2 digits; Estado de Mexico = 15), from the Marco Geoestadistico.';
COMMENT ON COLUMN catalog.municipality.inegi_code IS
    'INEGI municipality code (MUN, 3 digits) within inegi_state_code, from the Marco Geoestadistico. '
    'Not the cadastral code. NULL until loaded from the official INEGI catalog.';

-- Optional geostatistical location of a synthetic parcel (public codes, never personal data),
-- so exercises can be aggregated with census data at locality, AGEB or block level.
ALTER TABLE synthetic.parcel
    ADD COLUMN inegi_locality_code text,
    ADD COLUMN inegi_ageb_code     text,
    ADD COLUMN inegi_block_code    text,
    ADD CONSTRAINT parcel_inegi_locality_code_check CHECK (inegi_locality_code ~ '^[0-9]{4}$'),
    ADD CONSTRAINT parcel_inegi_ageb_code_check     CHECK (inegi_ageb_code ~ '^[0-9]{3}[0-9A-P]$'),
    ADD CONSTRAINT parcel_inegi_block_code_check    CHECK (inegi_block_code ~ '^[0-9]{3}$'),
    -- Each level needs the one above it: block -> AGEB -> locality.
    ADD CONSTRAINT parcel_inegi_hierarchy_check CHECK (
        (inegi_ageb_code IS NULL OR inegi_locality_code IS NOT NULL)
        AND (inegi_block_code IS NULL OR inegi_ageb_code IS NOT NULL));
COMMENT ON COLUMN synthetic.parcel.inegi_ageb_code IS
    'INEGI urban AGEB (3 digits + check character 0-9 or A-P), Marco Geoestadistico.';
