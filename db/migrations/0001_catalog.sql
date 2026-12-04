-- 0001_catalog: public reference data (ADR-09).
--
-- Rules:
--   * Every row keeps its source (source_document_id + page) and, where it applies, its validity.
--   * Nothing is computed here. Published figures are stored exactly as published; checks such as
--     "lot area = frontage x depth" belong to the data pipeline (V2), not to this schema.
--   * Official text (municipality names, street names, decree titles) is stored in Spanish as
--     published; identifiers and control codes are in English.
--   * All names are schema-qualified so the migration does not depend on search_path.

CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;

-- Documents every catalog row points to (gazettes, codes, manuals, datasets).
CREATE TABLE catalog.source_document (
    id            uuid        PRIMARY KEY DEFAULT uuidv7(),
    kind          text        NOT NULL,
    title         text        NOT NULL,
    publisher     text        NOT NULL,
    published_on  date        NOT NULL,
    url           text,
    sha256        text,
    retrieved_on  date,
    created_at    timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT source_document_kind_check
        CHECK (kind IN ('gazette', 'code', 'manual', 'regulation', 'dataset')),
    CONSTRAINT source_document_title_check     CHECK (btrim(title) <> ''),
    CONSTRAINT source_document_publisher_check CHECK (btrim(publisher) <> ''),
    CONSTRAINT source_document_url_check       CHECK (url ~ '^https://'),
    CONSTRAINT source_document_sha256_check    CHECK (sha256 ~ '^[0-9a-f]{64}$'),
    CONSTRAINT source_document_sha256_key      UNIQUE (sha256)
);
COMMENT ON TABLE catalog.source_document IS
    'Official documents that catalog rows cite. sha256 identifies the exact file used.';

-- One edition of the unit value tables per jurisdiction and year (e.g. MX-MEX 2027, Decree 386).
CREATE TABLE catalog.value_table_edition (
    id                  uuid        PRIMARY KEY DEFAULT uuidv7(),
    jurisdiction        text        NOT NULL,
    year                smallint    NOT NULL,
    decree              text        NOT NULL,
    source_document_id  uuid        NOT NULL REFERENCES catalog.source_document (id),
    status              text        NOT NULL DEFAULT 'draft',
    effective_from      date        NOT NULL,
    effective_to        date,
    valid_during        daterange   GENERATED ALWAYS AS (daterange(effective_from, effective_to, '[)')) STORED,
    created_at          timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT value_table_edition_jurisdiction_check CHECK (jurisdiction ~ '^MX-[A-Z]{3}$'),
    CONSTRAINT value_table_edition_year_check         CHECK (year BETWEEN 2000 AND 2100),
    CONSTRAINT value_table_edition_decree_check       CHECK (btrim(decree) <> ''),
    CONSTRAINT value_table_edition_status_check       CHECK (status IN ('draft', 'validated', 'published')),
    CONSTRAINT value_table_edition_dates_check        CHECK (effective_to IS NULL OR effective_to > effective_from),
    CONSTRAINT value_table_edition_year_key           UNIQUE (jurisdiction, year),
    CONSTRAINT value_table_edition_no_overlap         UNIQUE (jurisdiction, valid_during WITHOUT OVERLAPS)
);
COMMENT ON TABLE catalog.value_table_edition IS
    'Edition of the unit value tables. jurisdiction is ISO 3166-2 (MX-MEX = Estado de Mexico). '
    'effective_to is exclusive; NULL means still in force. Validity periods never overlap.';

CREATE TABLE catalog.municipality (
    id                  uuid        PRIMARY KEY DEFAULT uuidv7(),
    jurisdiction        text        NOT NULL,
    name                text        NOT NULL,
    inegi_code          text,
    source_document_id  uuid        REFERENCES catalog.source_document (id),
    created_at          timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT municipality_jurisdiction_check CHECK (jurisdiction ~ '^MX-[A-Z]{3}$'),
    CONSTRAINT municipality_name_check         CHECK (btrim(name) <> ''),
    CONSTRAINT municipality_inegi_code_check   CHECK (inegi_code ~ '^[0-9]{3}$'),
    CONSTRAINT municipality_name_key           UNIQUE (jurisdiction, name),
    CONSTRAINT municipality_inegi_code_key     UNIQUE (jurisdiction, inegi_code)
);
COMMENT ON COLUMN catalog.municipality.name IS 'Name exactly as published in the decree (Spanish).';
COMMENT ON COLUMN catalog.municipality.inegi_code IS
    'Municipality code taken from the official INEGI catalog and cited in source_document_id. '
    'NULL until loaded from that source; never typed by hand.';

CREATE TABLE catalog.homogeneous_zone (
    id               uuid        PRIMARY KEY DEFAULT uuidv7(),
    edition_id       uuid        NOT NULL REFERENCES catalog.value_table_edition (id) ON DELETE CASCADE,
    municipality_id  uuid        NOT NULL REFERENCES catalog.municipality (id),
    zone_code        text        NOT NULL,
    geom             extensions.geometry(MultiPolygon, 4326),
    created_at       timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT homogeneous_zone_zone_code_check CHECK (zone_code ~ '^[0-9]{2}$'),
    CONSTRAINT homogeneous_zone_key             UNIQUE (edition_id, municipality_id, zone_code)
);
COMMENT ON COLUMN catalog.homogeneous_zone.geom IS 'Optional; synthetic cartography only.';

-- Record type 1 of the decree: homogeneous area (protocol section 1).
CREATE TABLE catalog.homogeneous_area (
    id               uuid          PRIMARY KEY DEFAULT uuidv7(),
    edition_id       uuid          NOT NULL,
    municipality_id  uuid          NOT NULL,
    zone_code        text          NOT NULL,
    cod              text          NOT NULL,
    area_type        text          NOT NULL,
    frontage_m       numeric(10,2) NOT NULL,
    depth_m          numeric(10,2) NOT NULL,
    lot_area_m2      numeric(12,2) NOT NULL,
    value_per_m2     numeric(14,2) NOT NULL,
    source_page      integer       NOT NULL,
    source_line      integer,
    created_at       timestamptz   NOT NULL DEFAULT now(),
    CONSTRAINT homogeneous_area_zone_fkey
        FOREIGN KEY (edition_id, municipality_id, zone_code)
        REFERENCES catalog.homogeneous_zone (edition_id, municipality_id, zone_code) ON DELETE CASCADE,
    CONSTRAINT homogeneous_area_cod_check          CHECK (cod ~ '^[0-9]{3}$'),
    CONSTRAINT homogeneous_area_area_type_check    CHECK (area_type ~ '^[A-Z]$'),
    CONSTRAINT homogeneous_area_frontage_m_check   CHECK (frontage_m > 0),
    CONSTRAINT homogeneous_area_depth_m_check      CHECK (depth_m > 0),
    CONSTRAINT homogeneous_area_lot_area_m2_check  CHECK (lot_area_m2 > 0),
    CONSTRAINT homogeneous_area_value_per_m2_check CHECK (value_per_m2 > 0),
    CONSTRAINT homogeneous_area_source_page_check  CHECK (source_page > 0),
    CONSTRAINT homogeneous_area_source_line_check  CHECK (source_line > 0),
    -- V4 of the validation protocol: cod is unique per municipality and record type.
    -- If the decree legitimately repeats a cod, revise V4 and this constraint together.
    CONSTRAINT homogeneous_area_cod_key UNIQUE (edition_id, municipality_id, cod)
);
COMMENT ON TABLE catalog.homogeneous_area IS
    'Homogeneous area as published: typical lot (frontage, depth, area) and land value per m2. '
    'lot_area_m2 is stored as published; the pipeline (V2) compares it with frontage x depth.';

CREATE TABLE catalog.homogeneous_area_block (
    homogeneous_area_id  uuid NOT NULL REFERENCES catalog.homogeneous_area (id) ON DELETE CASCADE,
    block_code           text NOT NULL,
    CONSTRAINT homogeneous_area_block_code_check CHECK (btrim(block_code) <> ''),
    PRIMARY KEY (homogeneous_area_id, block_code)
);
COMMENT ON TABLE catalog.homogeneous_area_block IS 'Blocks (manzanas) listed for a homogeneous area.';

-- Record type 2 of the decree: value band along a street (protocol section 1).
CREATE TABLE catalog.value_band (
    id               uuid          PRIMARY KEY DEFAULT uuidv7(),
    edition_id       uuid          NOT NULL,
    municipality_id  uuid          NOT NULL,
    zone_code        text          NOT NULL,
    street_name      text          NOT NULL,
    cod              text          NOT NULL,
    value_per_m2     numeric(14,2) NOT NULL,
    source_page      integer       NOT NULL,
    source_line      integer,
    created_at       timestamptz   NOT NULL DEFAULT now(),
    CONSTRAINT value_band_zone_fkey
        FOREIGN KEY (edition_id, municipality_id, zone_code)
        REFERENCES catalog.homogeneous_zone (edition_id, municipality_id, zone_code) ON DELETE CASCADE,
    CONSTRAINT value_band_street_name_check  CHECK (btrim(street_name) <> ''),
    CONSTRAINT value_band_cod_check          CHECK (cod ~ '^[0-9]{3}$'),
    CONSTRAINT value_band_value_per_m2_check CHECK (value_per_m2 > 0),
    CONSTRAINT value_band_source_page_check  CHECK (source_page > 0),
    CONSTRAINT value_band_source_line_check  CHECK (source_line > 0),
    CONSTRAINT value_band_cod_key UNIQUE (edition_id, municipality_id, cod)
);
COMMENT ON COLUMN catalog.value_band.street_name IS 'Street (vialidad) exactly as published (Spanish).';

CREATE TABLE catalog.value_band_block (
    value_band_id  uuid NOT NULL REFERENCES catalog.value_band (id) ON DELETE CASCADE,
    block_code     text NOT NULL,
    CONSTRAINT value_band_block_code_check CHECK (btrim(block_code) <> ''),
    PRIMARY KEY (value_band_id, block_code)
);

-- Adjustment factors from the cadastral manual. The formula lives in the engine;
-- definition only holds the published table or parameters.
CREATE TABLE catalog.adjustment_factor (
    id                  uuid        PRIMARY KEY DEFAULT uuidv7(),
    jurisdiction        text        NOT NULL,
    kind                text        NOT NULL,
    version             text        NOT NULL,
    source_document_id  uuid        NOT NULL REFERENCES catalog.source_document (id),
    manual_section      text        NOT NULL,
    is_judgment         boolean     NOT NULL DEFAULT false,
    definition          jsonb       NOT NULL,
    effective_from      date        NOT NULL,
    effective_to        date,
    valid_during        daterange   GENERATED ALWAYS AS (daterange(effective_from, effective_to, '[)')) STORED,
    created_at          timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT adjustment_factor_jurisdiction_check CHECK (jurisdiction ~ '^MX-[A-Z]{3}$'),
    CONSTRAINT adjustment_factor_kind_check
        CHECK (kind IN ('frontage', 'depth', 'shape', 'topography', 'corner', 'age', 'conservation')),
    CONSTRAINT adjustment_factor_version_check        CHECK (btrim(version) <> ''),
    CONSTRAINT adjustment_factor_manual_section_check CHECK (btrim(manual_section) <> ''),
    CONSTRAINT adjustment_factor_definition_check     CHECK (jsonb_typeof(definition) = 'object'),
    CONSTRAINT adjustment_factor_dates_check          CHECK (effective_to IS NULL OR effective_to > effective_from),
    CONSTRAINT adjustment_factor_version_key          UNIQUE (jurisdiction, kind, version),
    CONSTRAINT adjustment_factor_no_overlap           UNIQUE (jurisdiction, kind, valid_during WITHOUT OVERLAPS)
);
COMMENT ON COLUMN catalog.adjustment_factor.is_judgment IS
    'True when applying the factor depends on the appraiser''s judgment ("criterio").';

-- Result of each run of the validation layers V1-V5 (data-pipeline/protocolo_validacion.md).
CREATE TABLE catalog.validation_run (
    id                uuid        PRIMARY KEY DEFAULT uuidv7(),
    edition_id        uuid        NOT NULL REFERENCES catalog.value_table_edition (id) ON DELETE CASCADE,
    check_code        text        NOT NULL,
    passed            boolean     NOT NULL,
    details           jsonb       NOT NULL DEFAULT '{}'::jsonb,
    pipeline_version  text        NOT NULL,
    ran_at            timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT validation_run_check_code_check CHECK (check_code IN ('V1', 'V2', 'V3', 'V4', 'V5')),
    CONSTRAINT validation_run_pipeline_version_check CHECK (btrim(pipeline_version) <> '')
);

-- Foreign keys used for joins get their own index (the composite unique keys cover the zone FKs).
CREATE INDEX value_table_edition_source_document_idx ON catalog.value_table_edition (source_document_id);
CREATE INDEX homogeneous_zone_municipality_idx        ON catalog.homogeneous_zone (municipality_id);
CREATE INDEX homogeneous_area_zone_idx                ON catalog.homogeneous_area (edition_id, municipality_id, zone_code);
CREATE INDEX value_band_zone_idx                      ON catalog.value_band (edition_id, municipality_id, zone_code);
CREATE INDEX validation_run_edition_idx               ON catalog.validation_run (edition_id, check_code);
