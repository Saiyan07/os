import math
import sqlite3

import pandas as pd

from app.schemas import CorrelationResult, CorrelationsResponse


def _correlation(
    frame: pd.DataFrame, left: str, right: str
) -> CorrelationResult:
    usable = frame[[left, right]].dropna()
    observations = len(usable)
    if observations < 2 or usable[left].nunique() < 2 or usable[right].nunique() < 2:
        return CorrelationResult(correlation=None, observations=observations)

    value = usable[left].corr(usable[right])
    if pd.isna(value) or not math.isfinite(float(value)):
        return CorrelationResult(correlation=None, observations=observations)
    return CorrelationResult(correlation=float(value), observations=observations)


def calculate_correlations(
    connection: sqlite3.Connection, user_id: int
) -> CorrelationsResponse:
    habits_cursor = connection.execute(
        "SELECT * FROM habitss WHERE user_id = ?", (user_id,)
    )
    sleeps_cursor = connection.execute(
        "SELECT * FROM sleep_logs WHERE user_id = ?", (user_id,)
    )
    habits = pd.DataFrame.from_records(
        habits_cursor.fetchall(),
        columns=[column[0] for column in habits_cursor.description],
    )
    sleeps = pd.DataFrame.from_records(
        sleeps_cursor.fetchall(),
        columns=[column[0] for column in sleeps_cursor.description],
    )
    merged = habits.merge(sleeps, on="date", how="inner")
    return CorrelationsResponse(
        caffeine_vs_deep_sleep=_correlation(
            merged, "caffeine_mg", "deep_sleep_min"
        ),
        screen_time_vs_efficiency=_correlation(
            merged, "screen_time_min", "efficiency"
        ),
    )
