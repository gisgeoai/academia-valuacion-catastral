-- 0003_cadastral_codes: align the catalog with the Manual Catastral del Estado de Mexico
-- (Gaceta del Gobierno, 29 May 2024, Seccion Segunda, Tomo CCXVII No. 95;
-- https://igecem.edomex.gob.mx/manual-catastral-estado-mexico).

-- Municipalities carry two different codes: the cadastral code used in the first three
-- characters of the clave catastral (art. 28 of the Reglamento del Titulo Quinto del Codigo
-- Financiero; Manual section II.4.1 a), e.g. Toluca = 101) and the INEGI code (Toluca = 106).
ALTER TABLE catalog.municipality
    ADD COLUMN cadastral_code text,
    ADD CONSTRAINT municipality_cadastral_code_check CHECK (cadastral_code ~ '^[0-9]{3}$'),
    ADD CONSTRAINT municipality_cadastral_code_key   UNIQUE (jurisdiction, cadastral_code);
COMMENT ON COLUMN catalog.municipality.cadastral_code IS
    'Code in characters 1-3 of the clave catastral (art. 28, Reglamento del Titulo Quinto del Codigo '
    'Financiero del Estado de Mexico y Municipios). Not the INEGI code. NULL until loaded from that source.';

-- Homogeneous area code: one letter for land use plus one digit for the hierarchy level
-- (Manual p. 119; art. 193 of the Codigo Financiero). The decree may publish only the letter.
ALTER TABLE catalog.homogeneous_area
    DROP CONSTRAINT homogeneous_area_area_type_check,
    ADD CONSTRAINT homogeneous_area_area_type_check CHECK (area_type ~ '^[A-Z][0-9]?$');
COMMENT ON COLUMN catalog.homogeneous_area.area_type IS
    'Land-use letter, optionally followed by the hierarchy digit (Manual Catastral 2024, p. 119).';

-- Value bands (Manual p. 119): numeric code from 300 upwards, an axis (E) / margin (M)
-- identifier or one of its combinations, and exactly one street key (clave de calle:
-- 3 digits of the origin zone, 4 consecutive digits, 1 letter for the street type).
ALTER TABLE catalog.value_band
    ADD COLUMN band_side  text,
    ADD COLUMN street_key text,
    ADD CONSTRAINT value_band_cod_range_check  CHECK (cod >= '300'),
    ADD CONSTRAINT value_band_band_side_check  CHECK (band_side IN ('E', 'M', 'EM', 'ME', 'EME', 'MEM')),
    ADD CONSTRAINT value_band_street_key_check CHECK (street_key ~ '^[0-9]{7}[A-Z]$');
COMMENT ON COLUMN catalog.value_band.band_side IS
    'E = axis (both sides of the street), M = margin (one side), or a combination along the band.';
COMMENT ON COLUMN catalog.value_band.street_key IS
    'Clave de calle as published: origin zone (3 digits), street number (4 digits), street type (1 letter).';
