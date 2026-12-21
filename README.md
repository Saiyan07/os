# RoutineOS

RoutineOS is split into two deployable projects:

- `frontend/` — Next.js interface, deployed separately to Vercel.
- `backend/` — FastAPI API and Python dependencies, deployable to Render.
- Turso — hosted database used by the API; it is not where application code is deployed.

## Run locally

From the repository root, create a virtual environment and install backend
dependencies:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
```

Start the API from the `backend/` directory:

```powershell
Set-Location backend
uvicorn app.main:app --reload
```

Start the frontend in a second terminal:

```powershell
Set-Location frontend
npm run dev
```

The API uses `routineos.db` locally unless Turso credentials are configured.
Swagger UI is at <http://127.0.0.1:8000/docs>.

To use Turso locally, copy `backend/.env.example` to `backend/.env`, fill in
your credentials, and start the API with `uvicorn --env-file .env --reload`
from the `backend/` directory. Do not commit the `.env` file.

## Deploy the database and API

1. Create a Turso database and an authentication token.
2. Deploy the repository to Render using the root `render.yaml` Blueprint.
3. Set `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, and `ROUTINEOS_AUTH_SECRET`
   when Render prompts for them. Generate the auth secret with
   `python -c "import secrets; print(secrets.token_urlsafe(48))"`. The API refuses
   to start in production if required credentials are missing.
4. Set `ROUTINEOS_CORS_ORIGINS` in Render to the exact Vercel site origin, for
   example `https://your-app.vercel.app`.

Users can register with an email and password. Passwords are stored as Argon2
hashes, and each account can access only its own habits and sleep records. The
first account created receives existing records that have no owner; later
accounts start with empty histories.

The local `routineos.db` file is not automatically copied to Turso. Keep it as a
backup and import its records separately if you need them in the hosted database.

## Deploy the frontend

1. Create a Vercel project from this repository and set its Root Directory to
   `frontend`.
2. Set `NEXT_PUBLIC_ROUTINEOS_API_URL` to the deployed Render API URL. For the
   Render service in this repository, that is normally
   `https://routineos-api.onrender.com`; the frontend uses that as its production
   default if the variable is omitted.
3. Redeploy after setting or changing the environment variable.

## Tests

From the repository root:

```powershell
pytest
```

Tests use temporary local SQLite databases and do not require Turso credentials.
