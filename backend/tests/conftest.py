import os

# Antes de importar la app: ninguna prueba debe recurrir a la base de desarrollo.
os.environ["APP_ENV"] = "test"
