from fastapi import APIRouter

from app.auth import CurrentUser
from app.database import get_connection
from app.schemas import CorrelationsResponse
from app.services.analytics import calculate_correlations

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/correlations", response_model=CorrelationsResponse)
def correlations(user: CurrentUser) -> CorrelationsResponse:
    with get_connection() as connection:
        return calculate_correlations(connection, user.id)
