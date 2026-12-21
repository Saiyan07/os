import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import auth as auth_router
from app.database import initialize_database
from app.routers import analytics, habits, sleep
from app.security import get_auth_secret

allowed_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "ROUTINEOS_CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    ).split(",")
    if origin.strip()
]


@asynccontextmanager
async def lifespan(_: FastAPI):
    get_auth_secret()
    initialize_database()
    yield


app = FastAPI(title="RoutineOS API", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_router.router)
app.include_router(habits.router)
app.include_router(sleep.router)
app.include_router(analytics.router)


@app.get("/")
def root() -> dict[str, str]:
    return {"message": "RoutineOS is live"}
