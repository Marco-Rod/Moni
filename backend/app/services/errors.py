class NotFoundError(Exception):
    """El recurso no existe o no pertenece al usuario."""


class ConflictError(Exception):
    """La petición es válida, pero no con los datos actuales."""


class InvalidFieldError(Exception):
    def __init__(self, field: str, message: str) -> None:
        super().__init__(message)
        self.field = field
        self.message = message
