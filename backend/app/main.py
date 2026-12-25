from fastapi import FastAPI

from app.api import debts, health, institutions, payments
from app.api.errors import ValidationErrorOut, register_error_handlers

app = FastAPI(title="Moni", version="0.1.0", responses={422: {"model": ValidationErrorOut}})
register_error_handlers(app)
app.include_router(health.router)
app.include_router(institutions.router)
app.include_router(debts.router)
app.include_router(payments.router)
