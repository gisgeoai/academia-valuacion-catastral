-- CI bootstrap: recreates what the lab template provides before migrations run
-- (owner role, database and schemas, PostGIS in the extensions schema).
-- Runs as the superuser of a throwaway container; never used against a real server.
\set ON_ERROR_STOP 1

CREATE ROLE academia_owner NOLOGIN;
-- template0: the PostGIS image installs extensions into its default database and templates.
CREATE DATABASE academia OWNER academia_owner TEMPLATE template0 ENCODING 'UTF8';

\connect academia
CREATE SCHEMA extensions AUTHORIZATION academia_owner;
CREATE SCHEMA catalog    AUTHORIZATION academia_owner;
CREATE SCHEMA synthetic  AUTHORIZATION academia_owner;
CREATE SCHEMA app        AUTHORIZATION academia_owner;
CREATE EXTENSION postgis SCHEMA extensions;
ALTER DATABASE academia SET search_path = app, catalog, synthetic, extensions;
