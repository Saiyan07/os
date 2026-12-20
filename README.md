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
3. Set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` when Render prompts for them.
   The API creates missing tables on startup.
4. Set `ROUTINEOS_CORS_ORIGINS` in Render to the exact Vercel site origin, for
   example `https://your-app.vercel.app`.

The local `routineos.db` file is not automatically copied to Turso. Keep it as a
backup and import its records separately if you need them in the hosted database.

## Deploy the frontend

1. Create a Vercel project from this repository and set its Root Directory to
   `frontend`.
2. Add `NEXT_PUBLIC_ROUTINEOS_API_URL` with the deployed Render API URL, such as
   `https://routineos-api.onrender.com`.
3. Redeploy after setting the environment variable.

## Tests

From the repository root:

```powershell
pytest
```

Tests use temporary local SQLite databases and do not require Turso credentials.
