import sqlite3

from fastapi import APIRouter, HTTPException, status

from app.auth import CurrentUser
from app.database import get_connection, is_integrity_error, row_to_dict
from app.schemas import AccountCredentials, AuthTokenResponse, UserResponse
from app.security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["authentication"])


def _token_response(user: UserResponse) -> AuthTokenResponse:
    return AuthTokenResponse(
        access_token=create_access_token(user.id),
        user=user,
    )


@router.post(
    "/register",
    response_model=AuthTokenResponse,
    status_code=status.HTTP_201_CREATED,
)
def register(account: AccountCredentials) -> AuthTokenResponse:
    email = str(account.email).strip().lower()
    try:
        with get_connection() as connection:
            cursor = connection.execute(
                "INSERT INTO users (email, password_hash) VALUES (?, ?)",
                (email, hash_password(account.password)),
            )
            user_id = int(cursor.lastrowid)
            result = connection.execute(
                "SELECT id FROM users ORDER BY id LIMIT 1"
            )
            first_user_id = int(result.fetchone()[0])
            if user_id == first_user_id:
                for table in ("habitss", "sleep_logs", "sleep_summaries"):
                    connection.execute(
                        f"UPDATE {table} SET user_id = ? WHERE user_id IS NULL",
                        (user_id,),
                    )
            result = connection.execute(
                "SELECT id, email FROM users WHERE id = ?", (user_id,)
            )
            row = result.fetchone()
    except (sqlite3.IntegrityError, ValueError) as error:
        if not is_integrity_error(error):
            raise
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        ) from error
    user = UserResponse(**row_to_dict(row, result.description))
    return _token_response(user)


@router.post("/login", response_model=AuthTokenResponse)
def login(account: AccountCredentials) -> AuthTokenResponse:
    email = str(account.email).strip().lower()
    with get_connection() as connection:
        result = connection.execute(
            "SELECT id, email, password_hash FROM users WHERE email = ?",
            (email,),
        )
        row = result.fetchone()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email or password is incorrect.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    account_data = row_to_dict(row, result.description)
    if not verify_password(account.password, str(account_data["password_hash"])):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email or password is incorrect.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user = UserResponse(
        id=int(account_data["id"]),
        email=str(account_data["email"]),
    )
    return _token_response(user)


@router.get("/me", response_model=UserResponse)
def current_account(user: CurrentUser) -> UserResponse:
    return user
