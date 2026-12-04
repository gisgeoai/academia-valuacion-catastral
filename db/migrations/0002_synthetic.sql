-- 0002_synthetic: fictitious parcels, buildings and condominiums for exercises (ADR-09).
--
-- Never real or institutional data. Every parcel key starts with "SYN-" so it can never be
-- mistaken for a real cadastral key. Expected results are produced by packages/motor-valuacion
-- and stored here with the engine version; nothing is computed in SQL.

CREATE TABLE synthetic.parcel (
    id               uuid          PRIMARY KEY DEFAULT uuidv7(),
    synthetic_key    text          NOT NULL,
    edition_id       uuid          NOT NULL,
    municipality_id  uuid          NOT NULL,
    zone_code        text          NOT NULL,
    geom             extensions.geometry(MultiPolygon, 4326),
    frontage_m       numeric(10,2),
    depth_m          numeric(10,2),
    area_m2          numeric(12,2) NOT NULL,
    educational_note text,
    created_at       timestamptz   NOT NULL DEFAULT now(),
    CONSTRAINT parcel_zone_fkey
        FOREIGN KEY (edition_id, municipality_id, zone_code)
        REFERENCES catalog.homogeneous_zone (edition_id, municipality_id, zone_code),
    CONSTRAINT parcel_synthetic_key_check CHECK (synthetic_key ~ '^SYN-[A-Z0-9]+(-[A-Z0-9]+)*$'),
    CONSTRAINT parcel_frontage_m_check    CHECK (frontage_m > 0),
    CONSTRAINT parcel_depth_m_check       CHECK (depth_m > 0),
    CONSTRAINT parcel_area_m2_check       CHECK (area_m2 > 0),
    CONSTRAINT parcel_synthetic_key_key   UNIQUE (synthetic_key),
    -- Lets learning_case require the same edition as its parcel.
    CONSTRAINT parcel_id_edition_key      UNIQUE (id, edition_id)
);
COMMENT ON TABLE synthetic.parcel IS 'Fictitious parcel. Never real data.';
COMMENT ON COLUMN synthetic.parcel.area_m2 IS
    'Input of the exercise. The engine recomputes it and the exercise compares both.';

CREATE TABLE synthetic.building (
    id             uuid          PRIMARY KEY DEFAULT uuidv7(),
    parcel_id      uuid          NOT NULL REFERENCES synthetic.parcel (id) ON DELETE CASCADE,
    typology       text          NOT NULL,
    class          text          NOT NULL,
    age_years      smallint      NOT NULL,
    conservation   text          NOT NULL,
    levels         smallint      NOT NULL,
    built_area_m2  numeric(12,2) NOT NULL,
    is_reported    boolean       NOT NULL DEFAULT true,
    created_at     timestamptz   NOT NULL DEFAULT now(),
    CONSTRAINT building_typology_check      CHECK (btrim(typology) <> ''),
    CONSTRAINT building_class_check         CHECK (btrim(class) <> ''),
    CONSTRAINT building_conservation_check  CHECK (btrim(conservation) <> ''),
    CONSTRAINT building_age_years_check     CHECK (age_years >= 0),
    CONSTRAINT building_levels_check        CHECK (levels > 0),
    CONSTRAINT building_built_area_m2_check CHECK (built_area_m2 > 0)
);
COMMENT ON COLUMN synthetic.building.is_reported IS
    'False for the "unreported construction" edge case (construccion no manifestada).';

CREATE TABLE synthetic.condominium (
    id           uuid        PRIMARY KEY DEFAULT uuidv7(),
    parcel_id    uuid        NOT NULL REFERENCES synthetic.parcel (id) ON DELETE CASCADE,
    regime       text        NOT NULL,
    description  text,
    created_at   timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT condominium_regime_check   CHECK (btrim(regime) <> ''),
    CONSTRAINT condominium_parcel_id_key  UNIQUE (parcel_id)
);

CREATE TABLE synthetic.condominium_unit (
    id               uuid         PRIMARY KEY DEFAULT uuidv7(),
    condominium_id   uuid         NOT NULL REFERENCES synthetic.condominium (id) ON DELETE CASCADE,
    unit_code        text         NOT NULL,
    kind             text         NOT NULL,
    undivided_share  numeric(9,6),
    created_at       timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT condominium_unit_unit_code_check CHECK (btrim(unit_code) <> ''),
    CONSTRAINT condominium_unit_kind_check      CHECK (kind IN ('private', 'common_area')),
    CONSTRAINT condominium_unit_share_range_check
        CHECK (undivided_share > 0 AND undivided_share <= 1),
    -- Only private units carry an undivided share (indiviso); common areas do not.
    -- Domain rule to be confirmed by vale-valuadora.
    CONSTRAINT condominium_unit_share_by_kind_check
        CHECK ((kind = 'private') = (undivided_share IS NOT NULL)),
    CONSTRAINT condominium_unit_code_key UNIQUE (condominium_id, unit_code)
);
COMMENT ON COLUMN synthetic.condominium_unit.undivided_share IS
    'Share as a fraction (0.250000 = 25 %). The private units of a condominium add up to exactly '
    '1.000000; the case author assigns any rounding remainder to one unit.';

-- Integrity check (not a calculation): the undivided shares of a condominium add up to 1.
CREATE FUNCTION synthetic.assert_undivided_total(p_condominium_id uuid)
RETURNS void
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_total numeric;
BEGIN
    -- A condominium deleted in the same transaction has nothing left to check.
    IF NOT EXISTS (SELECT 1 FROM synthetic.condominium WHERE id = p_condominium_id) THEN
        RETURN;
    END IF;

    SELECT sum(undivided_share) INTO v_total
    FROM synthetic.condominium_unit
    WHERE condominium_id = p_condominium_id AND kind = 'private';

    IF v_total IS DISTINCT FROM 1 THEN
        RAISE EXCEPTION 'undivided shares of condominium % add up to %, expected 1.000000',
            p_condominium_id, coalesce(v_total, 0)
            USING ERRCODE = 'check_violation',
                  HINT = 'Assign the rounding remainder to one private unit.';
    END IF;
END;
$$;

CREATE FUNCTION synthetic.check_undivided_shares()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF TG_OP IN ('UPDATE', 'DELETE') THEN
        PERFORM synthetic.assert_undivided_total(OLD.condominium_id);
    END IF;
    IF TG_OP IN ('INSERT', 'UPDATE') THEN
        PERFORM synthetic.assert_undivided_total(NEW.condominium_id);
    END IF;
    RETURN NULL;
END;
$$;

-- Deferred to commit so all units of a condominium can be inserted first.
CREATE CONSTRAINT TRIGGER condominium_unit_shares_total
    AFTER INSERT OR UPDATE OR DELETE ON synthetic.condominium_unit
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION synthetic.check_undivided_shares();

CREATE TABLE synthetic.learning_case (
    id               uuid        PRIMARY KEY DEFAULT uuidv7(),
    kind             text        NOT NULL,
    parcel_id        uuid        NOT NULL,
    edition_id       uuid        NOT NULL,
    difficulty       smallint    NOT NULL,
    edge_case        text,
    expected_result  jsonb       NOT NULL,
    engine_version   text        NOT NULL,
    created_at       timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT learning_case_parcel_fkey
        FOREIGN KEY (parcel_id, edition_id) REFERENCES synthetic.parcel (id, edition_id),
    CONSTRAINT learning_case_kind_check       CHECK (kind IN ('parcel', 'condominium')),
    CONSTRAINT learning_case_difficulty_check CHECK (difficulty BETWEEN 1 AND 5),
    CONSTRAINT learning_case_edge_case_check  CHECK (edge_case IN ('boundary', 'unreported_construction')),
    CONSTRAINT learning_case_expected_result_check CHECK (jsonb_typeof(expected_result) = 'object'),
    CONSTRAINT learning_case_engine_version_check  CHECK (engine_version ~ '^[0-9]+\.[0-9]+\.[0-9]+$')
);
COMMENT ON COLUMN synthetic.learning_case.expected_result IS
    'Produced by packages/motor-valuacion at engine_version; never written by hand or by an LLM.';

CREATE INDEX parcel_zone_idx          ON synthetic.parcel (edition_id, municipality_id, zone_code);
CREATE INDEX building_parcel_idx      ON synthetic.building (parcel_id);
CREATE INDEX learning_case_parcel_idx ON synthetic.learning_case (parcel_id, edition_id);
