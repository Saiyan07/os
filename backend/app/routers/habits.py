import sqlite3
from collections.abc import Sequence

from fastapi import APIRouter, HTTPException, status

from app.auth import CurrentUser
from app.database import get_connection, is_integrity_error, row_to_dict
from app.schemas import HabitCreate, HabitResponse, HabitUpdate

router = APIRouter(prefix="/habits", tags=["habits"])


def _row_to_response(
    row: sqlite3.Row | tuple[object, ...],
    description: Sequence[Sequence[object]],
) -> HabitResponse:
    return HabitResponse(**row_to_dict(row, description))


@router.post("", response_model=HabitResponse, status_code=status.HTTP_201_CREATED)
def create_habit(habit: HabitCreate, user: CurrentUser) -> HabitResponse:
    try:
        with get_connection() as connection:
            cursor = connection.execute(
                """
                INSERT INTO habitss
                    (user_id, date, steps, caffeine_mg, water_ml, sleep_time_minutes, screen_time_min)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    user.id,
                    habit.date.isoformat(),
                    habit.steps,
                    habit.caffeine_mg,
                    habit.water_ml,
                    habit.sleep_time_minutes,
                    habit.screen_time_min,
                ),
            )
            result = connection.execute(
                "SELECT * FROM habitss WHERE id = ? AND user_id = ?",
                (cursor.lastrowid, user.id),
            )
            row = result.fetchone()
    except (sqlite3.IntegrityError, ValueError) as error:
        if not is_integrity_error(error):
            raise
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A habit record already exists for that date.",
        ) from error
    return _row_to_response(row, result.description)


@router.get("", response_model=list[HabitResponse])
def list_habits(user: CurrentUser) -> list[HabitResponse]:
    with get_connection() as connection:
        result = connection.execute(
            "SELECT * FROM habitss WHERE user_id = ? ORDER BY date", (user.id,)
        )
        rows = result.fetchall()
    return [_row_to_response(row, result.description) for row in rows]


@router.get("/{habit_id}", response_model=HabitResponse)
def get_habit(habit_id: int, user: CurrentUser) -> HabitResponse:
    with get_connection() as connection:
        result = connection.execute(
            "SELECT * FROM habitss WHERE id = ? AND user_id = ?",
            (habit_id, user.id),
        )
        row = result.fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Habit record not found.")
    return _row_to_response(row, result.description)


@router.patch("/{habit_id}", response_model=HabitResponse)
def update_habit(habit_id: int, update: HabitUpdate, user: CurrentUser) -> HabitResponse:
    values = update.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="No fields were supplied.")
    non_nullable_nulls = [
        field for field, value in values.items()
        if value is None and field != "screen_time_min"
    ]
    if non_nullable_nulls:
        raise HTTPException(
            status_code=422,
            detail=f"These fields cannot be null: {', '.join(non_nullable_nulls)}.",
        )
    if "date" in values and values["date"] is not None:
        values["date"] = values["date"].isoformat()
    assignments = ", ".join(f"{field} = ?" for field in values)
    with get_connection() as connection:
        try:
            cursor = connection.execute(
                f"UPDATE habitss SET {assignments} WHERE id = ? AND user_id = ?",
                (*values.values(), habit_id, user.id),
            )
        except (sqlite3.IntegrityError, ValueError) as error:
            if not is_integrity_error(error):
                raise
            if "date" not in values:
                raise
            raise HTTPException(
                status_code=409, detail="A habit record already exists for that date."
            ) from error
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Habit record not found.")
        result = connection.execute(
            "SELECT * FROM habitss WHERE id = ? AND user_id = ?",
            (habit_id, user.id),
        )
        row = result.fetchone()
    return _row_to_response(row, result.description)


@router.delete("/{habit_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_habit(habit_id: int, user: CurrentUser) -> None:
    with get_connection() as connection:
        cursor = connection.execute(
            "DELETE FROM habitss WHERE id = ? AND user_id = ?",
            (habit_id, user.id),
        )
    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="Habit record not found.")
