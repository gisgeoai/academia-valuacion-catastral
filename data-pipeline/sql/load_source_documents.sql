-- Register the official documents of data/sources/citation_pages.json in catalog.source_document.
-- Run it through data-pipeline/load_source_documents.py: that script validates the index first and
-- sends one CSV row per document on standard input (read by \copy ... FROM pstdin).
-- Idempotent and conservative: a sha256 already registered is left untouched (DO NOTHING), so the
-- rows load_catalogs.sql owns (Decree 386, Reglamento) never change from here.
\set ON_ERROR_STOP 1
SET client_min_messages = warning;
BEGIN;
SET LOCAL ROLE :"role";

CREATE TEMP TABLE stage_source_document (
    kind text, title text, publisher text, published_on text, sha256 text, url text, retrieved_on text
) ON COMMIT DROP;
\copy stage_source_document FROM pstdin WITH (FORMAT csv, HEADER match)

INSERT INTO catalog.source_document (kind, title, publisher, published_on, sha256, url, retrieved_on)
SELECT kind, title, publisher, published_on::date, sha256, url, retrieved_on::date
FROM stage_source_document
ON CONFLICT (sha256) DO NOTHING;

SELECT format('source documents registered: %s of %s in the index',
              count(d.id), count(*)) AS result
FROM stage_source_document s
LEFT JOIN catalog.source_document d ON d.sha256 = s.sha256 \gset
\echo :result

COMMIT;
