-- Identidad del entorno. Falla sin modificar nada si la base pertenece a otro clúster.
\getenv env_id TEST_ENV_ID
SELECT set_config('moni.env_id', :'env_id', false);

BEGIN;

DO $$
BEGIN
  IF to_regclass('moni_test_env.marker') IS NULL AND current_database() = 'postgres' AND EXISTS (
    SELECT FROM pg_database WHERE datname NOT IN ('postgres', 'template0', 'template1')
  ) THEN
    RAISE EXCEPTION 'El clúster no tiene marcador y ya contiene bases: no parece el de pruebas.';
  END IF;
END $$;

CREATE SCHEMA IF NOT EXISTS moni_test_env;
CREATE TABLE IF NOT EXISTS moni_test_env.marker (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  env_id uuid NOT NULL,
  system_identifier text NOT NULL
);
-- Los entornos creados antes del ADR-0008 no tienen esta columna.
ALTER TABLE moni_test_env.marker ADD COLUMN IF NOT EXISTS database_name text;
INSERT INTO moni_test_env.marker (env_id, system_identifier, database_name)
SELECT current_setting('moni.env_id')::uuid, system_identifier::text, current_database()
FROM pg_control_system()
ON CONFLICT DO NOTHING;
UPDATE moni_test_env.marker SET database_name = current_database() WHERE database_name IS NULL;
ALTER TABLE moni_test_env.marker ALTER COLUMN database_name SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM moni_test_env.marker m, pg_control_system() c
    WHERE m.env_id = current_setting('moni.env_id')::uuid
      AND m.system_identifier = c.system_identifier::text
      AND m.database_name = current_database()
  ) THEN
    RAISE EXCEPTION 'El marcador de % no coincide con TEST_ENV_ID o con este clúster.', current_database();
  END IF;
END $$;

COMMIT;
