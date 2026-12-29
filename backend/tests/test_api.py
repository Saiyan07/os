import importlib
import sqlite3

import pytest
from fastapi.testclient import TestClient


def make_client(tmp_path, monkeypatch, database=None, authenticate=True):
    database = database or tmp_path / "test.db"
    monkeypatch.setenv("ROUTINEOS_DATABASE", str(database))
    monkeypatch.setenv("ROUTINEOS_ENV", "test")
    monkeypatch.setenv("ROUTINEOS_AUTH_SECRET", "test-auth-secret-for-signing-tokens")
    monkeypatch.delenv("TURSO_DATABASE_URL", raising=False)
    monkeypatch.delenv("TURSO_AUTH_TOKEN", raising=False)
    import app.database

    importlib.reload(app.database)
    app.database.DATABASE_PATH = str(database)
    import app.main

    importlib.reload(app.main)
    app.database.initialize_database()
    client = TestClient(app.main.app)
    if authenticate:
        register_account(client, "test@example.com")
    return client


def register_account(client, email, password="correct-horse-battery"):
    response = client.post(
        "/auth/register",
        json={"email": email, "password": password},
    )
    assert response.status_code == 201
    client.headers.update(
        {"Authorization": f"Bearer {response.json()['access_token']}"}
    )
    return response.json()["user"]


def habit_payload(day="2026-10-01", screen=30):
    return {
        "date": day,
        "steps": 8000,
        "caffeine_mg": 120,
        "water_ml": 2000,
        "sleep_time_minutes": 420,
        "screen_time_min": screen,
    }


def sleep_payload(day="2026-10-01", deep=90, rem=80, light=250):
    return {
        "date": day,
        "bedtime": "23:00",
        "wake_time": "07:00",
        "deep_sleep_min": deep,
        "rem_sleep_min": rem,
        "light_sleep_min": light,
    }


def test_habit_crud_and_patch_only_changes_supplied_fields(tmp_path, monkeypatch):
    client = make_client(tmp_path, monkeypatch)
    response = client.post("/habits", json=habit_payload())
    assert response.status_code == 201
    habit_id = response.json()["id"]

    patched = client.patch(f"/habits/{habit_id}", json={"steps": 9000})
    assert patched.status_code == 200
    assert patched.json()["steps"] == 9000
    assert patched.json()["water_ml"] == 2000
    assert client.patch(f"/habits/{habit_id}", json={"steps": None}).status_code == 422
    cleared = client.patch(f"/habits/{habit_id}", json={"screen_time_min": None})
    assert cleared.status_code == 200
    assert cleared.json()["screen_time_min"] is None

    assert client.get(f"/habits/{habit_id}").status_code == 200
    assert client.delete(f"/habits/{habit_id}").status_code == 204
    assert client.get(f"/habits/{habit_id}").status_code == 404


def test_validation_and_missing_sleep_record(tmp_path, monkeypatch):
    client = make_client(tmp_path, monkeypatch)
    invalid = client.post("/habits", json=habit_payload())
    assert invalid.status_code == 201
    invalid = client.post(
        "/sleep",
        json={
            **sleep_payload("2026-10-02"),
            "deep_sleep_min": 200,
            "rem_sleep_min": 180,
            "light_sleep_min": 150,
        },
    )
    assert invalid.status_code == 422
    invalid_summary = client.post(
        "/sleep/summary", json={"hours": 7.5, "quality": 11}
    )
    assert invalid_summary.status_code == 422
    assert client.get("/sleep/999").status_code == 404


def test_sleep_efficiency_is_calculated_and_recalculated_on_update(tmp_path, monkeypatch):
    client = make_client(tmp_path, monkeypatch)

    created = client.post("/sleep", json={**sleep_payload(), "efficiency": 1})

    assert created.status_code == 201
    assert created.json()["efficiency"] == 87.5
    sleep_id = created.json()["id"]

    updated = client.patch(
        f"/sleep/{sleep_id}",
        json={"deep_sleep_min": 120, "efficiency": 1},
    )

    assert updated.status_code == 200
    assert updated.json()["efficiency"] == 93.8
    assert updated.json()["deep_sleep_min"] == 120


def test_account_authentication_and_private_records(tmp_path, monkeypatch):
    client = make_client(tmp_path, monkeypatch, authenticate=False)
    assert client.get("/habits").status_code == 401

    alice = register_account(client, "Alice@example.com")
    alice_habit = client.post("/habits", json=habit_payload()).json()
    alice_sleep = client.post("/sleep", json=sleep_payload()).json()

    duplicate = client.post(
        "/auth/register",
        json={"email": "alice@example.com", "password": "another-password"},
    )
    assert duplicate.status_code == 409
    wrong_password = client.post(
        "/auth/login",
        json={"email": "alice@example.com", "password": "wrong-password"},
    )
    assert wrong_password.status_code == 401

    client.headers.pop("Authorization")
    login = client.post(
        "/auth/login",
        json={"email": "ALICE@example.com", "password": "correct-horse-battery"},
    )
    assert login.status_code == 200
    client.headers.update({"Authorization": f"Bearer {login.json()['access_token']}"})
    assert login.json()["user"]["id"] == alice["id"]

    client.headers.pop("Authorization")
    bob = register_account(client, "bob@example.com")
    assert client.get("/habits").json() == []
    assert client.get("/sleep").json() == []
    assert client.get(f"/habits/{alice_habit['id']}").status_code == 404
    assert client.patch(f"/habits/{alice_habit['id']}", json={"steps": 10}).status_code == 404
    assert client.delete(f"/sleep/{alice_sleep['id']}").status_code == 404

    bob_habit = client.post("/habits", json=habit_payload()).json()
    assert bob_habit["id"] != alice_habit["id"]
    assert bob_habit["date"] == alice_habit["date"]
    assert client.get("/auth/me").json() == bob


def test_first_account_receives_existing_legacy_records(tmp_path, monkeypatch):
    database = tmp_path / "legacy.db"
    connection = sqlite3.connect(database)
    connection.executescript(
        """
        CREATE TABLE habitss (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL UNIQUE,
            steps INTEGER NOT NULL,
            caffeine_mg REAL NOT NULL,
            water_ml REAL NOT NULL,
            sleep_time_minutes INTEGER NOT NULL
        );
        INSERT INTO habitss VALUES (1, '2026-10-01', 8000, 120, 2000, 420);
        CREATE TABLE sleep_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL UNIQUE,
            bedtime TEXT NOT NULL,
            wake_time TEXT NOT NULL,
            deep_sleep_min INTEGER NOT NULL,
            rem_sleep_min INTEGER NOT NULL,
            light_sleep_min INTEGER NOT NULL,
            efficiency REAL NOT NULL
        );
        INSERT INTO sleep_logs VALUES (1, '2026-10-01', '23:00', '07:00', 90, 80, 250, 85);
        CREATE TABLE sleep_summaries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            hours REAL NOT NULL,
            quality INTEGER NOT NULL,
            recorded_at TEXT NOT NULL
        );
        INSERT INTO sleep_summaries VALUES (1, 7.5, 8, '2026-10-01T00:00:00+00:00');
        """
    )
    connection.commit()
    connection.close()

    client = make_client(tmp_path, monkeypatch, database=database, authenticate=False)
    first_user = register_account(client, "first@example.com")
    migrated_habits = client.get("/habits").json()
    migrated_sleep = client.get("/sleep").json()
    assert len(migrated_habits) == 1
    assert migrated_habits[0]["steps"] == 8000
    assert len(migrated_sleep) == 1
    assert migrated_sleep[0]["efficiency"] == 85
    assert client.get("/auth/me").json() == first_user
    import app.database

    with app.database.get_connection() as connection:
        migrated_summary = connection.execute(
            "SELECT user_id FROM sleep_summaries WHERE id = 1"
        ).fetchone()
    assert migrated_summary[0] == first_user["id"]

    client.headers.pop("Authorization")
    register_account(client, "second@example.com")
    assert client.get("/habits").json() == []
    assert client.get("/sleep").json() == []


def test_turso_requires_both_credentials(monkeypatch):
    import app.database

    monkeypatch.setenv("TURSO_DATABASE_URL", "libsql://example.turso.io")
    monkeypatch.delenv("TURSO_AUTH_TOKEN", raising=False)

    with pytest.raises(RuntimeError, match="must both be configured"):
        app.database.get_connection()


def test_production_requires_turso_credentials(monkeypatch):
    import app.database

    monkeypatch.setenv("ROUTINEOS_ENV", "production")
    monkeypatch.delenv("TURSO_DATABASE_URL", raising=False)
    monkeypatch.delenv("TURSO_AUTH_TOKEN", raising=False)

    with pytest.raises(RuntimeError, match="configured in production"):
        app.database.get_connection()


def test_turso_driver_supports_api_routes(tmp_path, monkeypatch):
    database_path = tmp_path / "turso.db"
    monkeypatch.setenv("TURSO_DATABASE_URL", str(database_path))
    monkeypatch.setenv("TURSO_AUTH_TOKEN", "local-test-token")

    import app.database

    importlib.reload(app.database)
    import app.main

    importlib.reload(app.main)
    with TestClient(app.main.app) as client:
        register_account(client, "turso@example.com")
        habit = client.post("/habits", json=habit_payload()).json()
        assert habit["date"] == "2026-10-01"
        assert client.post("/habits", json=habit_payload()).status_code == 409

        second_habit = client.post(
            "/habits",
            json={
                **habit_payload("2026-10-02", screen=45),
                "caffeine_mg": 180,
            },
        )
        assert second_habit.status_code == 201
        sleep = client.post("/sleep", json=sleep_payload()).json()
        assert sleep["efficiency"] == 87.5
        second_sleep = client.post(
            "/sleep",
            json={
                **sleep_payload("2026-10-02", deep=120, light=230),
                "rem_sleep_min": 100,
            },
        )
        assert second_sleep.status_code == 201
        analytics = client.get("/analytics/correlations")
        assert analytics.status_code == 200
        assert analytics.json()["caffeine_vs_deep_sleep"]["correlation"] == pytest.approx(
            1.0
        )


def test_create_sleep_summary_persists_hours_and_quality(tmp_path, monkeypatch):
    client = make_client(tmp_path, monkeypatch)

    response = client.post("/sleep/summary", json={"hours": 7.5, "quality": 8})

    assert response.status_code == 201
    body = response.json()
    assert body["hours"] == 7.5
    assert body["quality"] == 8
    assert body["id"] == 1
    assert body["recorded_at"].endswith("Z")


def test_correlations_known_data_and_insufficient_values(tmp_path, monkeypatch):
    client = make_client(tmp_path, monkeypatch)
    for index, (caffeine, deep, screen, light) in enumerate(
        [(100, 60, 10, 196), (200, 90, 20, 214), (300, 120, None, 232)]
    ):
        day = f"2026-10-{index + 1:02d}"
        client.post(
            "/habits",
            json={
                **habit_payload(day, screen),
                "caffeine_mg": caffeine,
            },
        )
        client.post(
            "/sleep",
            json=sleep_payload(day, deep, light=light),
        )

    result = client.get("/analytics/correlations")
    assert result.status_code == 200
    body = result.json()
    assert body["caffeine_vs_deep_sleep"] == {"correlation": 1.0, "observations": 3}
    assert body["screen_time_vs_efficiency"]["correlation"] == pytest.approx(1.0)
    assert body["screen_time_vs_efficiency"]["observations"] == 2
