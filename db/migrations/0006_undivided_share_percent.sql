-- 0006_undivided_share_percent: store undivided shares as the Manual Catastral expresses them.
--
-- Manual Catastral del Estado de Mexico 2024 (section IV.4.3, PDF pp. 62-69): the indiviso is "the
-- percentage that corresponds to each condominium unit" over the common areas; the sum of all
-- indivisos "must equal one hundred percent"; worked examples use five decimals (3.47826 %,
-- 6.08696 %; 25 units adding up to exactly 100.00000). Migration 0002 stored a fraction with six
-- decimals, which cannot hold 0.0347826 exactly. Tables are empty (disposable lab copy).

ALTER TABLE synthetic.condominium_unit
    DROP CONSTRAINT condominium_unit_share_range_check,
    DROP CONSTRAINT condominium_unit_share_by_kind_check;

ALTER TABLE synthetic.condominium_unit RENAME COLUMN undivided_share TO undivided_share_pct;
ALTER TABLE synthetic.condominium_unit
    ALTER COLUMN undivided_share_pct TYPE numeric(8,5) USING round(undivided_share_pct * 100, 5);

ALTER TABLE synthetic.condominium_unit
    ADD CONSTRAINT condominium_unit_share_pct_range_check
        CHECK (undivided_share_pct > 0 AND undivided_share_pct <= 100),
    -- Only private units carry an indiviso (Manual IV.4.3); common areas are shared through it.
    ADD CONSTRAINT condominium_unit_share_by_kind_check
        CHECK ((kind = 'private') = (undivided_share_pct IS NOT NULL));
COMMENT ON COLUMN synthetic.condominium_unit.undivided_share_pct IS
    'Indiviso (PIN) in percent with five decimals, as in the Manual Catastral 2024 (e.g. 3.47826). '
    'The private units of a condominium add up to exactly 100.00000.';

CREATE OR REPLACE FUNCTION synthetic.assert_undivided_total(p_condominium_id uuid)
RETURNS void
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_total numeric;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM synthetic.condominium WHERE id = p_condominium_id) THEN
        RETURN;
    END IF;

    SELECT sum(undivided_share_pct) INTO v_total
    FROM synthetic.condominium_unit
    WHERE condominium_id = p_condominium_id AND kind = 'private';

    IF v_total IS DISTINCT FROM 100 THEN
        RAISE EXCEPTION 'undivided shares of condominium % add up to % %%, expected 100.00000',
            p_condominium_id, coalesce(v_total, 0)
            USING ERRCODE = 'check_violation',
                  HINT = 'Manual Catastral 2024 IV.4.3: the sum of all indivisos must equal 100 %.';
    END IF;
END;
$$;
