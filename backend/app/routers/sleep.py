import sqlite3
from collections.abc import Sequence
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, status

from app.auth import CurrentUser
from app.database import get_connection, is_integrity_error, row_to_dict
from app.schemas import (
    SleepCreate,
    SleepResponse,
    SleepSummaryCreate,
    SleepSummaryResponse,
    SleepUpdate,
)

router = APIRouter(prefix="/sleep", tags=["sleep"])


def _row_to_response(
    row: sqlite3.Row | tuple[object, ...],
    description: Sequence[Sequence[object]],
) -> SleepResponse:
    return SleepResponse(**row_to_dict(row, description))


@router.post(
    "/summary",
    response_model=SleepSummaryResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_sleep_summary(
    summary: SleepSummaryCreate, user: CurrentUser
) -> SleepSummaryResponse:
    recorded_at = datetime.now(timezone.utc)
    with get_connection() as connection:
        cursor = connection.execute(
            """
            INSERT INTO sleep_summaries (user_id, hours, quality, recorded_at)
            VALUES (?, ?, ?, ?)
            """,
            (user.id, summary.hours, summary.quality, recorded_at.isoformat()),
        )
        result = connection.execute(
            "SELECT * FROM sleep_summaries WHERE id = ?", (cursor.lastrowid,)
        )
        row = result.fetchone()
    return SleepSummaryResponse(**row_to_dict(row, result.description))


@router.post("", response_model=SleepResponse, status_code=status.HTTP_201_CREATED)
def create_sleep(sleep: SleepCreate, user: CurrentUser) -> SleepResponse:
    try:
        with get_connection() as connection:
            cursor = connection.execute(
                """
                INSERT INTO sleep_logs
                    (user_id, date, bedtime, wake_time, deep_sleep_min, rem_sleep_min,
                     light_sleep_min, efficiency)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    user.id,
                    sleep.date.isoformat(),
                    sleep.bedtime.isoformat(),
                    sleep.wake_time.isoformat(),
                    sleep.deep_sleep_min,
                    sleep.rem_sleep_min,
                    sleep.light_sleep_min,
                    sleep.efficiency,
                ),
            )
            result = connection.execute(
                "SELECT * FROM sleep_logs WHERE id = ? AND user_id = ?",
                (cursor.lastrowid, user.id),
            )
            row = result.fetchone()
    except (sqlite3.IntegrityError, ValueError) as error:
        if not is_integrity_error(error):
            raise
        raise HTTPException(
            status_code=409,
            detail="A sleep record already exists for that date.",
        ) from error
    return _row_to_response(row, result.description)


@router.get("", response_model=list[SleepResponse])
def list_sleep(user: CurrentUser) -> list[SleepResponse]:
    with get_connection() as connection:
        result = connection.execute(
            "SELECT * FROM sleep_logs WHERE user_id = ? ORDER BY date", (user.id,)
        )
        rows = result.fetchall()
    return [_row_to_response(row, result.description) for row in rows]


@router.get("/{sleep_id}", response_model=SleepResponse)
def get_sleep(sleep_id: int, user: CurrentUser) -> SleepResponse:
    with get_connection() as connection:
        result = connection.execute(
            "SELECT * FROM sleep_logs WHERE id = ? AND user_id = ?",
            (sleep_id, user.id),
        )
        row = result.fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Sleep record not found.")
    return _row_to_response(row, result.description)


@router.patch("/{sleep_id}", response_model=SleepResponse)
def update_sleep(
    sleep_id: int, update: SleepUpdate, user: CurrentUser
) -> SleepResponse:
    values = update.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="No fields were supplied.")
    null_fields = [field for field, value in values.items() if value is None]
    if null_fields:
        raise HTTPException(
            status_code=422,
            detail=f"These fields cannot be null: {', '.join(null_fields)}.",
        )
    for field in ("date", "bedtime", "wake_time"):
        if field in values and values[field] is not None:
            values[field] = values[field].isoformat()
    assignments = ", ".join(f"{field} = ?" for field in values)
    with get_connection() as connection:
        try:
            cursor = connection.execute(
                f"UPDATE sleep_logs SET {assignments} WHERE id = ? AND user_id = ?",
                (*values.values(), sleep_id, user.id),
            )
        except (sqlite3.IntegrityError, ValueError) as error:
            if not is_integrity_error(error):
                raise
            if "date" not in values:
                raise
            raise HTTPException(
                status_code=409, detail="A sleep record already exists for that date."
            ) from error
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Sleep record not found.")
        result = connection.execute(
            "SELECT * FROM sleep_logs WHERE id = ? AND user_id = ?",
            (sleep_id, user.id),
        )
        row = result.fetchone()
    return _row_to_response(row, result.description)


@router.delete("/{sleep_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_sleep(sleep_id: int, user: CurrentUser) -> None:
    with get_connection() as connection:
        cursor = connection.execute(
            "DELETE FROM sleep_logs WHERE id = ? AND user_id = ?",
            (sleep_id, user.id),
        )
    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="Sleep record not found.")
