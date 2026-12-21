from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.database import get_connection, row_to_dict
from app.schemas import UserResponse
from app.security import get_auth_secret

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None, Depends(bearer_scheme)
    ],
) -> UserResponse:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Sign in to access this resource.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if credentials is None:
        raise unauthorized

    try:
        payload = jwt.decode(
            credentials.credentials,
            get_auth_secret(),
            algorithms=["HS256"],
        )
        user_id = int(payload["sub"])
    except (jwt.InvalidTokenError, KeyError, TypeError, ValueError):
        raise unauthorized from None

    with get_connection() as connection:
        result = connection.execute(
            "SELECT id, email FROM users WHERE id = ?", (user_id,)
        )
        row = result.fetchone()
    if row is None:
        raise unauthorized
    return UserResponse(**row_to_dict(row, result.description))


CurrentUser = Annotated[UserResponse, Depends(get_current_user)]
