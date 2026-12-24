import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from shared.common_utils.api import DB
from src.config.env_var import get_settings
from src.routes import api

settings = get_settings()
app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="Single restaurant demo. Use Authorize with the demo account. All payment entries are simulated.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL.rstrip("/")],
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
app.include_router(api)
logger = logging.getLogger("uvicorn.error")


@app.exception_handler(RequestValidationError)
async def validation_error(request: Request, exc: RequestValidationError):
    # Never echo raw credentials or request bodies.
    return JSONResponse(
        status_code=422,
        content={
            "detail": [
                {"loc": list(e["loc"]), "msg": e["msg"], "type": e["type"]}
                for e in exc.errors()
            ]
        },
    )


@app.exception_handler(SQLAlchemyError)
async def db_error(request: Request, exc: SQLAlchemyError):
    logger.error("Database operation failed (%s)", type(exc).__name__)
    if isinstance(exc, IntegrityError):
        return JSONResponse(
            status_code=409, content={"detail": "Duplicate value or invalid reference."}
        )
    return JSONResponse(
        status_code=503,
        content={"detail": "Database error. Refresh the record before retrying."},
    )


@app.get("/")
def root():
    return {"message": settings.APP_NAME, "docs": "/docs"}


@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "Restaurant Billing Backend"}


@app.get("/ready")
def ready(db: DB):
    db.execute(text("SELECT 1"))
    return {"status": "ready"}
