-- Move one edition of the value tables to the next state, in a single transaction.
--
-- Called by data-pipeline/promote_edition.py only after it has checked the V1-V5 evidence
-- (data-pipeline/sql/edition_evidence.sql). The WHERE clause is the guard: the update applies only
-- when the edition is still in the state the script saw, so a concurrent change cannot be
-- overwritten. Zero rows updated means the state moved meanwhile and the script reports it.
--
-- Nothing else is touched: the values, the blocks and the validation runs stay as they are.
--
-- Variables: jurisdiction, year, from_status, to_status, role.

BEGIN;
SET LOCAL ROLE :"role";

UPDATE catalog.value_table_edition
   SET status = :'to_status'
 WHERE jurisdiction = :'jurisdiction'
   AND year = :year
   AND status = :'from_status';

SELECT json_build_object('jurisdiction', jurisdiction, 'year', year, 'status', status)
  FROM catalog.value_table_edition
 WHERE jurisdiction = :'jurisdiction' AND year = :year;

COMMIT;
