-- 0010_edition_in_force: an edition is 'draft', 'validated' or 'in_force', not 'published'.
--
-- The norm separates publication from force. The Legislature approves the tables and they are published in the
-- Gaceta del Gobierno, but "los valores unitarios aprobados iniciaran su vigencia a partir del primer dia del mes
-- de enero del siguiente ano" (CFEM art. 195 section III, last paragraph). After publication the municipal
-- cadastral authority still cross-checks the printed tables against what the council validated and asks for a
-- fe de erratas when they differ (Manual Catastral 2024, apartado IV, rule VCI004). So "published" says nothing
-- about whether an edition may be used to appraise, while "in force" does.
--
-- States, as docs/reglas-valuacion.md section 6.1 documents them:
--   * draft     extracted from the decree, cross-check not complete; the engine does not appraise with it;
--   * validated layers V1-V5 of data-pipeline/protocolo_validacion.md pass with no differences and the rows were
--               checked against the Gaceta; the engine appraises only in an explicit practice mode;
--   * in_force  published and effective_from has arrived (>= 1 January of the exercise); the engine appraises.
--
-- No row holds 'published' (the loaders never write status: data-pipeline/sql/load_catalogs.sql leaves the
-- default 'draft'), so the rename needs no data change. Promotion is done by
-- data-pipeline/promote_edition.py, which refuses to promote without the V1-V5 evidence in
-- catalog.validation_run.

ALTER TABLE catalog.value_table_edition
    DROP CONSTRAINT value_table_edition_status_check,
    ADD CONSTRAINT value_table_edition_status_check
        CHECK (status IN ('draft', 'validated', 'in_force'));

COMMENT ON COLUMN catalog.value_table_edition.status IS
    'draft: extracted, cross-check incomplete. validated: V1-V5 with no differences and checked against the '
    'Gaceta. in_force: published and effective_from reached (CFEM 195). The engine appraises with in_force, '
    'or with validated in an explicit practice mode.';
