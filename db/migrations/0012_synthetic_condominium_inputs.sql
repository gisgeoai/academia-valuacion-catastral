-- 0012_synthetic_condominium_inputs: the synthetic schema holds every input of a condominium.
--
-- data/synthetic/<year>/condominiums.json (data-pipeline/generate_synthetic_condominiums.py) declares,
-- for each fictitious condominium, its matrix parcel (location and TT), its modality, each private
-- unit with its part, its TP, its private constructions and, when a memoria descriptiva or an
-- assembly gives it, its indiviso; and the common constructions. Migration 0002 predates the engine
-- and could hold none of that but the indiviso. The condominium tables are empty (the database is a
-- disposable copy of data/, ADR-09), so the new columns are NOT NULL without defaults where they can.
--
-- Two decisions of the maintainer (session 9):
--  1. The database stores the indivisos **as the exercise declares them**: none (the authority
--     computes them, RCAT art. 63 fr. IV c), all of them, or some of them and not closing at 100 %,
--     because three exercises teach exactly those refusals. Whether they close, and with what
--     tolerance, is the engine's judgment (docs/reglas-valuacion.md section 7.2, pending num. 11), as
--     the parcel exercises already store parcels the engine refuses. The deferred trigger of 0002 and
--     0006 that demanded exactly 100.00000 % goes.
--  2. The matrix parcel stays in synthetic.parcel, with a kind. Position in the block and shape are
--     judgment inputs of a parcel (Manual IV.4.1.1); the land of a condominium is valued with the bare
--     VUS (RCAT art. 64; Manual IV.4.3.4), so a matrix parcel has none of them.
--
-- Nothing here computes a value: the expected result of each condominium is produced by
-- packages/motor-valuacion and stored as-is in synthetic.learning_case.expected_result.

-- 1. Parcel: a fictitious parcel, or the matrix parcel of a fictitious condominium.
ALTER TABLE synthetic.parcel
    ADD COLUMN kind text NOT NULL DEFAULT 'parcel',
    ALTER COLUMN block_position DROP NOT NULL,
    ALTER COLUMN shape DROP NOT NULL,
    ADD CONSTRAINT parcel_kind_check CHECK (kind IN ('parcel', 'condominium')),
    -- The judgment inputs of the land belong to a parcel; a matrix parcel declares only where it is
    -- and its total surface TT (area_m2).
    ADD CONSTRAINT parcel_judgment_inputs_by_kind_check CHECK (
        CASE kind
            WHEN 'parcel' THEN block_position IS NOT NULL AND shape IS NOT NULL
            ELSE block_position IS NULL AND shape IS NULL AND frontage_m IS NULL AND depth_m IS NULL
                 AND inscribed_area_m2 IS NULL AND slope_height_m IS NULL AND usable_area_m2 IS NULL
        END),
    -- Lets a condominium and a learning case require the kind of their parcel.
    ADD CONSTRAINT parcel_id_kind_key UNIQUE (id, kind);
COMMENT ON COLUMN synthetic.parcel.kind IS
    'parcel: a fictitious parcel with its judgment inputs. condominium: the matrix parcel of a '
    'fictitious condominium; area_m2 is its TT and it has no position, shape or measures.';

-- 2. Condominium: modality, declared CT and where the declared indivisos come from.
ALTER TABLE synthetic.condominium
    DROP CONSTRAINT condominium_regime_check,
    DROP CONSTRAINT condominium_parcel_id_fkey;
ALTER TABLE synthetic.condominium RENAME COLUMN regime TO modality;
ALTER TABLE synthetic.condominium
    ADD COLUMN parcel_kind text NOT NULL DEFAULT 'condominium',
    ADD COLUMN total_construction_m2 numeric(12,2),
    ADD COLUMN undivided_source text,
    -- RCAT art. 63; Manual IV.4.3.2.
    ADD CONSTRAINT condominium_modality_check CHECK (modality IN ('horizontal', 'vertical', 'mixto')),
    ADD CONSTRAINT condominium_parcel_kind_check CHECK (parcel_kind = 'condominium'),
    ADD CONSTRAINT condominium_parcel_fkey
        FOREIGN KEY (parcel_id, parcel_kind) REFERENCES synthetic.parcel (id, kind) ON DELETE CASCADE,
    ADD CONSTRAINT condominium_total_construction_check CHECK (total_construction_m2 > 0),
    -- RCAT art. 63 fr. IV a) and b); c), the authority, is what the engine does when there is none.
    ADD CONSTRAINT condominium_undivided_source_check
        CHECK (undivided_source IN ('memoria-descriptiva', 'asamblea'));
COMMENT ON COLUMN synthetic.condominium.modality IS 'Horizontal, vertical or mixto (RCAT art. 63).';
COMMENT ON COLUMN synthetic.condominium.total_construction_m2 IS
    'CT as declared. When present the engine checks CC = CT - ΣCP (RCAT art. 63); NULL: nothing to check.';
COMMENT ON COLUMN synthetic.condominium.undivided_source IS
    'Document the declared indivisos come from (RCAT art. 63 fr. IV a or b). NULL when no unit declares one.';

-- 3. Units: every row is a private unit. Common areas are not units: the common land is TC = TT - ΣTP
-- and the common constructions are rows of synthetic.condominium_building without a unit.
DROP TRIGGER condominium_unit_shares_total ON synthetic.condominium_unit;
DROP FUNCTION synthetic.check_undivided_shares();
DROP FUNCTION synthetic.assert_undivided_total(uuid);
ALTER TABLE synthetic.condominium_unit
    DROP CONSTRAINT condominium_unit_share_by_kind_check,
    DROP CONSTRAINT condominium_unit_kind_check,
    DROP COLUMN kind,
    ADD COLUMN ordinal smallint NOT NULL,
    ADD COLUMN part text NOT NULL,
    ADD COLUMN private_land_m2 numeric(12,2),
    ADD CONSTRAINT condominium_unit_ordinal_check CHECK (ordinal > 0),
    ADD CONSTRAINT condominium_unit_part_check CHECK (part IN ('horizontal', 'vertical')),
    ADD CONSTRAINT condominium_unit_private_land_check CHECK (private_land_m2 > 0),
    -- «Determinable solo para condominios en su modalidad horizontal» (RCAT art. 63 fr. II).
    ADD CONSTRAINT condominium_unit_vertical_without_land_check
        CHECK (part = 'horizontal' OR private_land_m2 IS NULL),
    -- The order of the units is the order of the file.
    ADD CONSTRAINT condominium_unit_condominium_ordinal_key UNIQUE (condominium_id, ordinal),
    -- Lets a construction require that its unit belongs to its condominium.
    ADD CONSTRAINT condominium_unit_id_condominium_key UNIQUE (id, condominium_id);
COMMENT ON TABLE synthetic.condominium_unit IS 'Private unit of a fictitious condominium.';
COMMENT ON COLUMN synthetic.condominium_unit.part IS
    'Part of the condominium the unit belongs to; in a horizontal or vertical one it is the modality.';
COMMENT ON COLUMN synthetic.condominium_unit.private_land_m2 IS 'TP, private land area. Horizontal part only.';
COMMENT ON COLUMN synthetic.condominium_unit.undivided_share_pct IS
    'Declared indiviso (PIN) in percent with five decimals, as the Manual Catastral 2024 writes it. '
    'NULL when the exercise declares none. Stored as declared: whether the indivisos of a condominium '
    'close at 100 % is judged by the engine (RCAT art. 63 fr. IV), not by the database.';

-- 4. Constructions of a condominium: private (with their unit) and common (without one).
CREATE TABLE synthetic.condominium_building (
    id              uuid          PRIMARY KEY DEFAULT uuidv7(),
    condominium_id  uuid          NOT NULL REFERENCES synthetic.condominium (id) ON DELETE CASCADE,
    unit_id         uuid,
    ordinal         smallint      NOT NULL,
    typology        text          NOT NULL,
    unit            text          NOT NULL,
    quantity        numeric(12,2) NOT NULL,
    age_years       smallint      NOT NULL,
    conservation    text          NOT NULL,
    levels          smallint      NOT NULL,
    created_at      timestamptz   NOT NULL DEFAULT now(),
    CONSTRAINT condominium_building_unit_fkey
        FOREIGN KEY (unit_id, condominium_id)
        REFERENCES synthetic.condominium_unit (id, condominium_id) ON DELETE CASCADE,
    -- The same rules as synthetic.building (migrations 0002 and 0011).
    CONSTRAINT condominium_building_typology_check     CHECK (typology ~ '^[HCIQE][A-Z][1-4]$'),
    CONSTRAINT condominium_building_unit_check         CHECK (unit IN ('M2', 'ML', 'M3', 'KG', 'TON')),
    CONSTRAINT condominium_building_quantity_check     CHECK (quantity > 0),
    CONSTRAINT condominium_building_age_years_check    CHECK (age_years >= 0),
    CONSTRAINT condominium_building_conservation_check
        CHECK (conservation IN ('bueno', 'normal', 'regular', 'malo', 'ruinoso')),
    CONSTRAINT condominium_building_levels_check       CHECK (levels > 0),
    CONSTRAINT condominium_building_ordinal_check      CHECK (ordinal > 0),
    -- One order per unit, and one for the common constructions.
    CONSTRAINT condominium_building_ordinal_key UNIQUE NULLS NOT DISTINCT (condominium_id, unit_id, ordinal)
);
COMMENT ON TABLE synthetic.condominium_building IS
    'Construction of a fictitious condominium: private when unit_id is set, common when it is NULL. '
    'A common construction is declared whole; each unit''s share is the engine''s.';
COMMENT ON COLUMN synthetic.condominium_building.quantity IS
    'Quantity in the unit of measurement its typology is published in (column unit).';
CREATE INDEX condominium_building_unit_idx ON synthetic.condominium_building (unit_id);

-- 5. Learning case: its kind is the kind of its parcel.
ALTER TABLE synthetic.learning_case
    ADD CONSTRAINT learning_case_parcel_kind_fkey
        FOREIGN KEY (parcel_id, kind) REFERENCES synthetic.parcel (id, kind);
