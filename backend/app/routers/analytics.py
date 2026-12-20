from fastapi import APIRouter

from app.database import get_connection
from app.schemas import CorrelationsResponse
from app.services.analytics import calculate_correlations

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/correlations", response_model=CorrelationsResponse)
def correlations() -> CorrelationsResponse:
    with get_connection() as connection:
        return calculate_correlations(connection)
