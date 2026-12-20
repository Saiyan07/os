import os
import sqlite3
from collections.abc import Iterator, Sequence
from pathlib import Path


DATABASE_PATH = os.getenv(
    "ROUTINEOS_DATABASE",
    str(Path(__file__).resolve().parents[2] / "routineos.db"),
)


def get_connection() -> sqlite3.Connection:
    database_url = os.getenv("TURSO_DATABASE_URL")
    auth_token = os.getenv("TURSO_AUTH_TOKEN")

    if database_url or auth_token:
        if not database_url or not auth_token:
            raise RuntimeError(
                "TURSO_DATABASE_URL and TURSO_AUTH_TOKEN must both be configured."
            )
        try:
            import libsql
        except ImportError as error:
            raise RuntimeError(
                "The libsql package is required when using Turso."
            ) from error
        connection = libsql.connect(database=database_url, auth_token=auth_token)
    else:
        connection = sqlite3.connect(DATABASE_PATH)
        connection.execute("PRAGMA foreign_keys = ON")

    if isinstance(connection, sqlite3.Connection):
        connection.row_factory = sqlite3.Row
    return connection


def row_to_dict(
    row: sqlite3.Row | tuple[object, ...],
    description: Sequence[Sequence[object]],
) -> dict[str, object]:
    if isinstance(row, sqlite3.Row):
        return dict(row)
    return {
        str(column[0]): value
        for column, value in zip(description, row, strict=True)
    }


def is_integrity_error(error: Exception) -> bool:
    if isinstance(error, sqlite3.IntegrityError):
        return True
    return isinstance(error, ValueError) and str(error).startswith(
        (
            "UNIQUE constraint failed:",
            "NOT NULL constraint failed:",
            "CHECK constraint failed:",
            "FOREIGN KEY constraint failed:",
        )
    )


def initialize_database() -> None:
    with get_connection() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS habitss (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date TEXT NOT NULL UNIQUE,
                steps INTEGER NOT NULL CHECK (steps >= 0),
                caffeine_mg REAL NOT NULL CHECK (caffeine_mg >= 0),
                water_ml REAL NOT NULL CHECK (water_ml >= 0),
                sleep_time_minutes INTEGER NOT NULL CHECK (sleep_time_minutes >= 0),
                screen_time_min REAL CHECK (screen_time_min >= 0)
            )
            """
        )
        result = connection.execute("PRAGMA table_info(habitss)")
        columns = {
            str(row_to_dict(row, result.description)["name"])
            for row in result.fetchall()
        }
        if "screen_time_min" not in columns:
            connection.execute(
                "ALTER TABLE habitss ADD COLUMN screen_time_min REAL"
            )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS sleep_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                date TEXT NOT NULL UNIQUE,
                bedtime TEXT NOT NULL,
                wake_time TEXT NOT NULL,
                deep_sleep_min INTEGER NOT NULL CHECK (deep_sleep_min >= 0),
                rem_sleep_min INTEGER NOT NULL CHECK (rem_sleep_min >= 0),
                light_sleep_min INTEGER NOT NULL CHECK (light_sleep_min >= 0),
                efficiency REAL NOT NULL CHECK (efficiency >= 0 AND efficiency <= 100)
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS sleep_summaries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                hours REAL NOT NULL CHECK (hours > 0 AND hours <= 24),
                quality INTEGER NOT NULL CHECK (quality >= 1 AND quality <= 10),
                recorded_at TEXT NOT NULL
            )
            """
        )


def connection_context() -> Iterator[sqlite3.Connection]:
    with get_connection() as connection:
        yield connection
