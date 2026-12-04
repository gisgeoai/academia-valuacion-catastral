-- 0005_construction_unit_value: statewide construction unit values per edition.
--
-- Structure verified on Decree 386 (Tablas de valores 2027), pages 722-745 of the PDF: a single
-- table for the whole state with columns CODIGO, USO, CLASE, CATEGORIA, UNIDAD DE MEDIDA and
-- VALOR UNITARIO; 119 typologies; units M2, ML, M3, KG and TON.
-- Typology code (Manual Catastral 2024): use letter + class letter + category digit, e.g. HB3.
-- Values are stored as published; the engine applies them (age, conservation, levels).

CREATE TABLE catalog.construction_unit_value (
    id              uuid          PRIMARY KEY DEFAULT uuidv7(),
    edition_id      uuid          NOT NULL REFERENCES catalog.value_table_edition (id) ON DELETE CASCADE,
    code            text          NOT NULL,
    use_name        text,
    class_name      text,
    category        text          NOT NULL,
    unit            text          NOT NULL,
    value_per_unit  numeric(14,2) NOT NULL,
    source_page     integer       NOT NULL,
    created_at      timestamptz   NOT NULL DEFAULT now(),
    CONSTRAINT construction_unit_value_code_check        CHECK (code ~ '^[HCIQE][A-Z][1-4]$'),
    CONSTRAINT construction_unit_value_category_check    CHECK (btrim(category) <> ''),
    CONSTRAINT construction_unit_value_unit_check        CHECK (unit IN ('M2', 'ML', 'M3', 'KG', 'TON')),
    CONSTRAINT construction_unit_value_value_check       CHECK (value_per_unit > 0),
    CONSTRAINT construction_unit_value_source_page_check CHECK (source_page > 0),
    CONSTRAINT construction_unit_value_code_key          UNIQUE (edition_id, code)
);
COMMENT ON TABLE catalog.construction_unit_value IS
    'Construction unit values of an edition (one statewide table). Stored as published.';
COMMENT ON COLUMN catalog.construction_unit_value.code IS
    'Typology: use letter (H, C, I, Q, E) + class letter + category digit 1-4, e.g. HB3.';
COMMENT ON COLUMN catalog.construction_unit_value.category IS
    'Category exactly as published, including notes such as "BAJA (Malla o similar)".';
COMMENT ON COLUMN catalog.construction_unit_value.unit IS
    'Unit the value applies to: M2, ML (linear metre), M3, KG or TON.';
