-- Permisos dentro de cada base; las temporales heredan estos de la plantilla,
-- pero no los de la base (CONNECT, TEMPORARY), que se aplican al crearlas.
GRANT USAGE ON SCHEMA moni_test_env TO moni_test_admin, moni_test;
GRANT SELECT ON moni_test_env.marker TO moni_test_admin, moni_test;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

SELECT current_database() <> 'postgres' AS app \gset

\if :app
CREATE EXTENSION IF NOT EXISTS vector SCHEMA public;
GRANT USAGE ON SCHEMA public TO moni_test;
ALTER DEFAULT PRIVILEGES FOR ROLE moni_test_admin IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO moni_test;
ALTER DEFAULT PRIVILEGES FOR ROLE moni_test_admin IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO moni_test;
\endif
