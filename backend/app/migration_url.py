from collections.abc import Mapping


def is_test_context(environ: Mapping[str, str]) -> bool:
    """Basta una señal de pruebas para descartar la base de desarrollo."""
    return environ.get("APP_ENV") == "test" or any(
        name in environ for name in ("TEST_ENV_ID", "TEST_DATABASE_URL", "TEST_DATABASE_ADMIN_URL")
    )


def resolve_migration_url(environ: Mapping[str, str], development_url: str) -> str:
    """URL para Alembic cuando quien llama no proporciona una conexión explícita.

    En contexto de pruebas nunca recurre a la URL de desarrollo: falla si falta configuración.
    """
    if not is_test_context(environ):
        return development_url
    missing = [n for n in ("TEST_DATABASE_ADMIN_URL", "TEST_ENV_ID") if not environ.get(n)]
    if missing:
        raise RuntimeError(
            f"Migraciones en contexto de pruebas sin {' ni '.join(missing)}. "
            "Proporciona una conexión explícita o la configuración de pruebas; "
            "no se usará la base de desarrollo."
        )
    return environ["TEST_DATABASE_ADMIN_URL"]
