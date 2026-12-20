import importlib

import pytest
from fastapi.testclient import TestClient


def make_client(tmp_path, monkeypatch):
    database = tmp_path / "test.db"
    monkeypatch.setenv("ROUTINEOS_DATABASE", str(database))
    monkeypatch.delenv("TURSO_DATABASE_URL", raising=False)
    monkeypatch.delenv("TURSO_AUTH_TOKEN", raising=False)
    import app.database

    importlib.reload(app.database)
    app.database.DATABASE_PATH = str(database)
    import app.main

    importlib.reload(app.main)
    app.database.initialize_database()
    return TestClient(app.main.app)


def habit_payload(day="2026-10-01", screen=30):
    return {
        "date": day,
        "steps": 8000,
        "caffeine_mg": 120,
        "water_ml": 2000,
        "sleep_time_minutes": 420,
        "screen_time_min": screen,
    }


def sleep_payload(day="2026-10-01", deep=90, efficiency=85):
    return {
        "date": day,
        "bedtime": "23:00",
        "wake_time": "07:00",
        "deep_sleep_min": deep,
        "rem_sleep_min": 80,
        "light_sleep_min": 250,
        "efficiency": efficiency,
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
    invalid = client.post("/sleep", json={**sleep_payload("2026-10-02"), "efficiency": 101})
    assert invalid.status_code == 422
    invalid_summary = client.post(
        "/sleep/summary", json={"hours": 7.5, "quality": 11}
    )
    assert invalid_summary.status_code == 422
    assert client.get("/sleep/999").status_code == 404


def test_turso_requires_both_credentials(monkeypatch):
    import app.database

    monkeypatch.setenv("TURSO_DATABASE_URL", "libsql://example.turso.io")
    monkeypatch.delenv("TURSO_AUTH_TOKEN", raising=False)

    with pytest.raises(RuntimeError, match="must both be configured"):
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
        assert sleep["efficiency"] == 85
        second_sleep = client.post(
            "/sleep",
            json={
                **sleep_payload("2026-10-02", deep=120, efficiency=90),
                "rem_sleep_min": 100,
                "light_sleep_min": 230,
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
    for index, (caffeine, deep, screen, efficiency) in enumerate(
        [(100, 60, 10, 70), (200, 90, 20, 80), (300, 120, None, 90)]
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
            json=sleep_payload(day, deep, efficiency),
        )

    result = client.get("/analytics/correlations")
    assert result.status_code == 200
    body = result.json()
    assert body["caffeine_vs_deep_sleep"] == {"correlation": 1.0, "observations": 3}
    assert body["screen_time_vs_efficiency"]["correlation"] == pytest.approx(1.0)
    assert body["screen_time_vs_efficiency"]["observations"] == 2
