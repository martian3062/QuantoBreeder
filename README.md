# QuantoBreeder

This workspace now contains a clean starter for the stack you described:

- `apps/api`: FastAPI research service with Polars, DuckDB, XGBoost, vectorbt, MLflow, Dune, and Supabase integration points.
- `apps/web`: Next.js app-router frontend with Tailwind, Motion, GSAP, D3, React Three Fiber, and Three.js.

## Project shape

```text
apps/
  api/  -> quant engine, model APIs, platform integrations
  web/  -> landing page, auth flow, dashboard, research views
```

## Backend

```powershell
cd apps/api
python -m venv ..\..\.venv
..\..\.venv\Scripts\python -m pip install --upgrade pip
..\..\.venv\Scripts\python -m pip install -e .
..\..\.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```

Main endpoints:

- `/health`
- `/api/v1/research/snapshot`
- `/api/v1/research/backtest`
- `/api/v1/research/experiments`
- `/api/v1/research/platform-status`

## Frontend

The Next app is already scaffolded in `apps/web`.

```powershell
cd apps/web
npm.cmd install
npm.cmd run dev
```

## Environment

Copy the values from `.env.example` into:

- `apps/api/.env`
- `apps/web/.env.local`

Use the same Supabase project URL/key pair on both sides. Point `NEXT_PUBLIC_API_BASE_URL` at the FastAPI server.

## What is implemented

- Public landing page for the research lab
- Auth-oriented Next.js structure with `login`, `dashboard`, and `research` routes
- Supabase SSR client helpers and middleware guard for protected pages
- D3 factor chart and React Three Fiber scene
- GSAP hero animation and Motion-driven UI motion
- FastAPI research engine with synthetic market data, DuckDB ranking, optional XGBoost blending, vectorbt analytics, MLflow run inspection, and Dune/Supabase readiness checks
