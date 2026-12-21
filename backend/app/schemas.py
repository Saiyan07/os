from datetime import date as Date
from datetime import datetime
from datetime import time as Time
from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, Field


NonNegativeInt = Annotated[int, Field(ge=0)]
NonNegativeFloat = Annotated[float, Field(ge=0)]
SleepHours = Annotated[float, Field(gt=0, le=24, allow_inf_nan=False)]
SleepQuality = Annotated[int, Field(ge=1, le=10, strict=True)]


class AccountCredentials(BaseModel):
    email: EmailStr
    password: Annotated[str, Field(min_length=8, max_length=128)]


class UserResponse(BaseModel):
    id: int
    email: EmailStr


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class HabitCreate(BaseModel):
    date: Date
    steps: NonNegativeInt
    caffeine_mg: NonNegativeFloat
    water_ml: NonNegativeFloat
    sleep_time_minutes: NonNegativeInt
    screen_time_min: NonNegativeFloat | None = None


class HabitUpdate(BaseModel):
    date: Date | None = None
    steps: NonNegativeInt | None = None
    caffeine_mg: NonNegativeFloat | None = None
    water_ml: NonNegativeFloat | None = None
    sleep_time_minutes: NonNegativeInt | None = None
    screen_time_min: NonNegativeFloat | None = None


class HabitResponse(HabitCreate):
    id: int
    model_config = ConfigDict(from_attributes=True)


class SleepCreate(BaseModel):
    date: Date
    bedtime: Time
    wake_time: Time
    deep_sleep_min: NonNegativeInt
    rem_sleep_min: NonNegativeInt
    light_sleep_min: NonNegativeInt
    efficiency: Annotated[float, Field(ge=0, le=100)]


class SleepUpdate(BaseModel):
    date: Date | None = None
    bedtime: Time | None = None
    wake_time: Time | None = None
    deep_sleep_min: NonNegativeInt | None = None
    rem_sleep_min: NonNegativeInt | None = None
    light_sleep_min: NonNegativeInt | None = None
    efficiency: Annotated[float, Field(ge=0, le=100)] | None = None


class SleepResponse(SleepCreate):
    id: int
    model_config = ConfigDict(from_attributes=True)


class SleepSummaryCreate(BaseModel):
    hours: SleepHours
    quality: SleepQuality


class SleepSummaryResponse(SleepSummaryCreate):
    id: int
    recorded_at: datetime


class CorrelationResult(BaseModel):
    correlation: float | None
    observations: int


class CorrelationsResponse(BaseModel):
    caffeine_vs_deep_sleep: CorrelationResult
    screen_time_vs_efficiency: CorrelationResult
