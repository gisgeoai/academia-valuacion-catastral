-- 0011_synthetic_parcel_inputs: the synthetic schema holds every input the engine needs.
--
-- data/synthetic/<year>/parcels.json (data-pipeline/generate_synthetic_parcels.py) declares, for each
-- fictitious parcel, where it is (block, main access, new block) and the appraiser's judgment inputs
-- (position, shape, inscribed area, slope, restricted area; docs/reglas-valuacion.md section 3.5).
-- Migration 0002 predates the engine and had no column for them. The synthetic tables are empty (the
-- database is a disposable copy of data/, ADR-09), so the new columns are NOT NULL without defaults.
--
-- Nothing here computes a value: the expected result of each parcel is produced by
-- packages/motor-valuacion and stored as-is in synthetic.learning_case.expected_result.

-- 1. Parcel: location and judgment inputs.
ALTER TABLE synthetic.parcel
    ADD COLUMN block_code                text NOT NULL,
    ADD COLUMN main_access_street        text,
    ADD COLUMN band_code                 text,
    ADD COLUMN new_block_containing_area text,
    ADD COLUMN block_position            text NOT NULL,
    ADD COLUMN shape                     text NOT NULL,
    ADD COLUMN inscribed_area_m2         numeric(12,2),
    ADD COLUMN slope_height_m            numeric(8,2),
    ADD COLUMN usable_area_m2            numeric(12,2),
    ADD CONSTRAINT parcel_block_code_check     CHECK (block_code ~ '^[0-9]{3}$'),
    ADD CONSTRAINT parcel_main_access_check    CHECK (btrim(main_access_street) <> ''),
    ADD CONSTRAINT parcel_band_code_check      CHECK (band_code ~ '^[0-9]{3}$'),
    ADD CONSTRAINT parcel_new_block_area_check CHECK (new_block_containing_area ~ '^[0-9]{3}$'),
    -- A band code picks one of the bands of the main access, so it needs the street.
    ADD CONSTRAINT parcel_band_needs_street_check
        CHECK (band_code IS NULL OR main_access_street IS NOT NULL),
    -- A block created during the year has no published band yet (CFEM art. 198 Bis).
    ADD CONSTRAINT parcel_new_block_without_band_check
        CHECK (new_block_containing_area IS NULL OR band_code IS NULL),
    -- Manual IV.4.1.1 num. 6.
    ADD CONSTRAINT parcel_block_position_check CHECK (block_position IN
        ('interior', 'intermedio', 'esquinero', 'frentes-no-contiguos', 'cabecero', 'manzanero')),
    -- Manual IV.4.1.2 num. 1; the inscribed area exists exactly for an irregular shape.
    ADD CONSTRAINT parcel_shape_check CHECK (shape IN ('regular', 'irregular')),
    ADD CONSTRAINT parcel_inscribed_by_shape_check
        CHECK ((shape = 'irregular') = (inscribed_area_m2 IS NOT NULL)),
    ADD CONSTRAINT parcel_inscribed_area_check
        CHECK (inscribed_area_m2 > 0 AND inscribed_area_m2 < area_m2),
    ADD CONSTRAINT parcel_slope_height_check CHECK (slope_height_m >= 0),
    -- Manual IV.4.1.1 num. 7: zero is a total restriction; the usable area is less than the surface.
    ADD CONSTRAINT parcel_usable_area_check
        CHECK (usable_area_m2 >= 0 AND usable_area_m2 < area_m2),
    -- A zone is two digits in the decree; synthetic parcels use the published zones.
    ADD CONSTRAINT parcel_zone_code_check CHECK (zone_code ~ '^[0-9]{2}$');

COMMENT ON COLUMN synthetic.parcel.block_code IS
    'Block of the parcel, three digits. Published in the tables, except for the exercises of a new '
    'block and of a block off the table, which teach those two outcomes.';
COMMENT ON COLUMN synthetic.parcel.main_access_street IS
    'Street of the main access exactly as the decree prints it (never expanded or corrected). NULL when '
    'the exercise does not declare it.';
COMMENT ON COLUMN synthetic.parcel.band_code IS
    'COD of the band of the main access, declared only where the same street has two published values.';
COMMENT ON COLUMN synthetic.parcel.new_block_containing_area IS
    'Area that contains a block created during the fiscal year (CFEM art. 198 Bis).';
COMMENT ON COLUMN synthetic.parcel.block_position IS 'criterio: position in the block (Manual IV.4.1.1 num. 6).';
COMMENT ON COLUMN synthetic.parcel.inscribed_area_m2 IS
    'criterio: regular fraction of an irregular parcel (Manual IV.4.1.1 num. 3; IV.4.1.2).';
COMMENT ON COLUMN synthetic.parcel.slope_height_m IS 'criterio: height H of the slope (Manual IV.4.1.1 num. 5).';
COMMENT ON COLUMN synthetic.parcel.usable_area_m2 IS
    'Usable area under an official restriction ruling (Manual IV.4.1.1 num. 7). NULL without a ruling.';

-- 2. Building: measured in the unit its typology is published in.
-- The quantity of a fence is metres, of a cistern cubic metres (Manual IV.4.2, TERCERO), so the
-- column is not an area. The class is the second letter of the typology code (HB2 -> B), so a
-- separate column could only contradict it.
ALTER TABLE synthetic.building RENAME COLUMN built_area_m2 TO quantity;
ALTER TABLE synthetic.building RENAME CONSTRAINT building_built_area_m2_check TO building_quantity_check;
ALTER TABLE synthetic.building
    DROP CONSTRAINT building_class_check,
    DROP COLUMN class,
    DROP CONSTRAINT building_typology_check,
    DROP CONSTRAINT building_conservation_check,
    ADD COLUMN unit text NOT NULL,
    ADD COLUMN ordinal smallint NOT NULL,
    ADD CONSTRAINT building_typology_check CHECK (typology ~ '^[HCIQE][A-Z][1-4]$'),
    ADD CONSTRAINT building_unit_check CHECK (unit IN ('M2', 'ML', 'M3', 'KG', 'TON')),
    -- Manual IV.4.2.1 num. 2; RCAT art. 48 fr. II.
    ADD CONSTRAINT building_conservation_check
        CHECK (conservation IN ('bueno', 'normal', 'regular', 'malo', 'ruinoso')),
    ADD CONSTRAINT building_ordinal_check CHECK (ordinal > 0),
    -- The order of the units is the order of the expected result.
    ADD CONSTRAINT building_parcel_ordinal_key UNIQUE (parcel_id, ordinal);
COMMENT ON COLUMN synthetic.building.quantity IS
    'SC: quantity in the unit of measurement its typology is published in (column unit).';
COMMENT ON COLUMN synthetic.building.typology IS
    'Typology code as published: use, class and category (e.g. HB2), Decreto 386 pp. 722-724.';

-- 3. Learning case: which recipe it comes from, one case per parcel and kind.
ALTER TABLE synthetic.learning_case
    ADD COLUMN recipe text NOT NULL,
    ADD CONSTRAINT learning_case_recipe_check CHECK (recipe ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    ADD CONSTRAINT learning_case_parcel_kind_key UNIQUE (parcel_id, kind);
COMMENT ON COLUMN synthetic.learning_case.recipe IS
    'Recipe of data-pipeline/generate_synthetic_parcels.py: what the exercise teaches.';
