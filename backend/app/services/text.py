import unicodedata


def normalize(text: str) -> str:
    """Para comparar y ordenar sin distinguir mayúsculas ni acentos."""
    decomposed = unicodedata.normalize("NFKD", text.casefold())
    return "".join(c for c in decomposed if not unicodedata.combining(c))
