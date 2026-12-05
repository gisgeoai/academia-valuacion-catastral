-- 0008_area_cod_per_zone: a homogeneous-area row is identified as the decree prints it.
--
-- Decree 386 prints an area once per zone it touches and repeats its attributes. In Cuautitlan,
-- COD 004 (H3, 7 x 15, 105 m2, $3,263.00) appears in zona 01 (PDF p. 3) and in zona 02 (p. 4); COD 005
-- and COD 023 behave the same way. 0001 made cod unique per municipality, which rejects the second row.
--
-- Manual Catastral del Estado de Mexico 2024 (Gaceta 29-may-2024), catalog rule 20: area codes are
-- unique within the municipality. The Manual does not say whether one area may span several zones or
-- how the tables print it, so this is open for a certified appraiser. Until then:
--   * the stored row keeps its printed identity (edition, municipality, zone, cod) with page and line;
--   * V4 (data-pipeline/validate_land_values.py) compares the rows of one (municipality, cod) across
--     zones: identical attributes = warning "multi-zone area", different attributes = error.
-- Value bands keep their per-municipality uniqueness: no repeated band cod has been observed.

ALTER TABLE catalog.homogeneous_area
    DROP CONSTRAINT homogeneous_area_cod_key,
    ADD CONSTRAINT homogeneous_area_zone_cod_key UNIQUE (edition_id, municipality_id, zone_code, cod);

COMMENT ON CONSTRAINT homogeneous_area_zone_cod_key ON catalog.homogeneous_area IS
    'One row per printed (zone, cod). The same cod may repeat across zones with identical attributes '
    '(multi-zone area); V4 checks that consistency, the database does not.';
