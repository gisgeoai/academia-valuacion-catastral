-- Evidence an edition holds for promotion: its state, its dates and its validation runs per layer.
--
-- Read-only, one row of JSON on stdout (psql -tA). Called by data-pipeline/promote_edition.py, which
-- decides whether the edition may be promoted; nothing is written here.
--
-- Variables: jurisdiction (e.g. MX-MEX), year (e.g. 2027), role.

SET ROLE :"role";
SET default_transaction_read_only = on;

SELECT json_build_object(
    'jurisdiction', e.jurisdiction,
    'year', e.year,
    'decree', e.decree,
    'status', e.status,
    'effective_from', e.effective_from,
    'effective_to', e.effective_to,
    -- Municipalities of the jurisdiction in the catalog: the layers must cover every one of them.
    'municipalities', (SELECT count(*) FROM catalog.municipality m WHERE m.jurisdiction = e.jurisdiction),
    'checks', COALESCE((
        SELECT json_object_agg(v.check_code, json_build_object(
                   'passed', v.passed_rows,
                   'failed', v.failed_rows,
                   'municipalities', v.municipalities))
        FROM (
            SELECT r.check_code,
                   count(*) FILTER (WHERE r.passed)     AS passed_rows,
                   count(*) FILTER (WHERE NOT r.passed) AS failed_rows,
                   count(DISTINCT r.details->>'municipality_code') AS municipalities
            FROM catalog.validation_run r
            WHERE r.edition_id = e.id
            GROUP BY r.check_code
        ) v
    ), '{}'::json)
)
FROM catalog.value_table_edition e
WHERE e.jurisdiction = :'jurisdiction' AND e.year = :year;
