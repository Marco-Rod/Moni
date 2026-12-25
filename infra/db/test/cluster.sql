-- Roles y bases. Las contraseñas llegan por entorno y no se escriben en el log del servidor.
SET log_min_error_statement = panic;
SET log_statement = 'none';
\getenv admin_password TEST_ADMIN_PASSWORD
\getenv user_password TEST_USER_PASSWORD

SELECT format('CREATE ROLE %I', r) FROM unnest(ARRAY['moni_test_admin', 'moni_test']) r
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = r) \gexec

ALTER ROLE moni_test_admin LOGIN CREATEDB NOSUPERUSER NOCREATEROLE NOREPLICATION NOBYPASSRLS
  PASSWORD :'admin_password';
ALTER ROLE moni_test LOGIN NOCREATEDB NOSUPERUSER NOCREATEROLE NOREPLICATION NOBYPASSRLS
  PASSWORD :'user_password';

SELECT format('CREATE DATABASE %I TEMPLATE template0', d)
FROM unnest(ARRAY['moni_test', 'moni_test_template']) d
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = d) \gexec

-- Como propietario, moni_test_admin puede copiarla sin abrirla a todo rol con CREATEDB.
ALTER DATABASE moni_test_template OWNER TO moni_test_admin;
ALTER DATABASE moni_test_template IS_TEMPLATE false;

REVOKE ALL ON DATABASE postgres, template1, moni_test, moni_test_template FROM PUBLIC;
GRANT CONNECT ON DATABASE postgres TO moni_test_admin;
GRANT CONNECT ON DATABASE moni_test TO moni_test;
