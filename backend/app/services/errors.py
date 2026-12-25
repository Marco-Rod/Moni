class NotFoundError(Exception):
    """El recurso no existe o no pertenece al usuario."""


class InvalidFieldError(Exception):
    def __init__(self, field: str, message: str) -> None:
        super().__init__(message)
        self.field = field
        self.message = message
