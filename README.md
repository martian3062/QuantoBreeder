# QuantoBreeder

QuantoBreeder is a full-stack quant research starter built around a clean separation of concerns:

- `Next.js` owns the product shell, routing, public pages, and protected research UI
- `FastAPI` owns the research engine and data-serving APIs
- `Polars` and `DuckDB` own the data preparation and cross-sectional ranking path
- `XGBoost` and `vectorbt` own model blending and portfolio analytics
- `Supabase` is the intended app platform for auth, storage, database, and realtime
- `Dune` is the intended on-chain analytics source
- `MLflow` is the intended experiment tracking layer

This repository is intentionally structured so the app can run in three modes:

1. `UI-only demo mode`: the frontend works using fallback demo payloads
2. `Local research mode`: the frontend talks to the FastAPI service, which uses synthetic data where live services are not configured
3. `Full platform mode`: Supabase, Dune, and MLflow are configured and the whole system behaves like a real product-backed research lab

## Architecture Summary

The project is a small monorepo with two real applications:

```text
apps/
  api/  -> backend research engine and integration layer
  web/  -> frontend app shell and visualization layer
```

The top-level design principle is simple:

- keep research logic in Python
- keep app experience logic in Next.js
- keep third-party platform concerns behind small gateways
- let the frontend degrade gracefully when the backend or external services are not available

## High-Level System Design

```text
Browser
  |
  v
Next.js App Router
  |- public landing page
  |- login page
  |- protected dashboard pages
  |- protected research pages
  |
  v
Frontend data client (src/lib/api.ts)
  |
  v
FastAPI service
  |- settings/config
  |- routers
  |- typed response models
  |- research service
  |- external gateways
  |
  +--> Polars + DuckDB + XGBoost + vectorbt
  +--> Dune API
  +--> MLflow
  +--> Supabase
```

In other words:

- the browser never talks directly to Polars, DuckDB, or ML models
- the frontend fetches typed JSON from the API
- the API either computes results locally or fetches them from integrated services
- the UI uses fallbacks if the API is down or a service is not configured

## Repository Layout In Depth

```text
.
+-- .env.example
+-- .gitignore
+-- README.md
`-- apps
    +-- api
    |   +-- README.md
    |   +-- pyproject.toml
    |   `-- app
    |       +-- __init__.py
    |       +-- config.py
    |       +-- main.py
    |       +-- models.py
    |       +-- routers
    |       |   +-- health.py
    |       |   `-- research.py
    |       `-- services
    |           +-- external.py
    |           `-- research.py
    `-- web
        +-- README.md
        +-- package.json
        +-- next.config.ts
        +-- postcss.config.mjs
        +-- public
        `-- src
            +-- app
            |   +-- dashboard/page.tsx
            |   +-- globals.css
            |   +-- layout.tsx
            |   +-- login/page.tsx
            |   +-- page.tsx
            |   `-- research/page.tsx
            +-- components
            |   +-- auth-panel.tsx
            |   +-- factor-distribution-chart.tsx
            |   +-- hero.tsx
            |   +-- nav-shell.tsx
            |   +-- network-scene.tsx
            |   `-- performance-chart.tsx
            +-- lib
            |   +-- api.ts
            |   +-- demo-data.ts
            |   `-- supabase
            |       +-- client.ts
            |       +-- middleware.ts
            |       `-- server.ts
            +-- proxy.ts
            `-- types
                `-- research.ts
```

## Backend Architecture

The backend is a small service-oriented FastAPI app.

### Entry Point

File: `apps/api/app/main.py`

Responsibilities:

- create the FastAPI application
- load cached settings
- configure CORS
- register routers

This file should stay thin. It is app assembly code, not business logic.

### Configuration Layer

File: `apps/api/app/config.py`

Responsibilities:

- load environment variables from `apps/api/.env`
- define the supported settings contract
- normalize comma-separated values such as `cors_origins`
- provide a cached `get_settings()` dependency

Important design rule:

- every part of the backend should depend on `Settings`, not on raw environment reads

That keeps configuration explicit and testable.

### API Models

File: `apps/api/app/models.py`

Responsibilities:

- define the response schema for each endpoint
- keep request/response types explicit
- give the frontend a stable contract

Current API response models:

- `FactorObservation`
- `ResearchSnapshot`
- `BacktestPoint`
- `BacktestResponse`
- `ExperimentRun`
- `PlatformStatus`

### Router Layer

Files:

- `apps/api/app/routers/health.py`
- `apps/api/app/routers/research.py`

Responsibilities:

- map URLs to use cases
- inject dependencies
- return typed Pydantic models

Current routes:

- `GET /health`
- `GET /api/v1/research/snapshot`
- `GET /api/v1/research/backtest`
- `GET /api/v1/research/experiments`
- `GET /api/v1/research/platform-status`

Rule of thumb:

- routers should orchestrate
- services should compute

### Research Service

File: `apps/api/app/services/research.py`

This is the core backend domain layer.

Responsibilities:

1. Generate or load market history
2. Engineer research features
3. Blend in on-chain context
4. Rank assets
5. Build backtest curves
6. Calculate performance metrics
7. Return typed payloads for the UI

Current internal flow:

#### 1. `_price_history()`

Creates a synthetic market history for the configured asset universe.

Why it exists:

- the project can run immediately without a live market data provider
- the rest of the stack can be built before data plumbing is finalized

Later replacement:

- Binance, Coinbase, CCXT, Kaiko, Polygon, or another real data source

#### 2. `_feature_frame()`

Builds the latest factor snapshot.

Current factors:

- `momentum`
- `quality`
- `value`
- `on_chain`

Current processing steps:

- sort price history by `asset` and `date`
- compute daily returns with Polars
- compute momentum and rolling-stat features with Polars
- fetch Dune-like on-chain data through `DuneGateway`
- join price-derived factors with on-chain factors
- register the feature frame in DuckDB
- use SQL window functions and `percent_rank()` to rank the cross-section

This is an important architectural choice:

- `Polars` is used for vectorized frame transformations
- `DuckDB` is used for SQL-style ranking and aggregation

That split is practical and readable.

#### 3. `_blend_with_xgboost()`

Takes the factor output and produces a `model_score`.

Current behavior:

- tries to fit an `XGBRegressor`
- blends the raw factor composite with model predictions
- falls back to the DuckDB composite if XGBoost is unavailable

Why this matters:

- the app already reflects the intended research direction
- the system separates factor engineering from model scoring

Later replacement:

- real labels
- train/test splits
- walk-forward model training
- feature stores
- model registry promotion

#### 4. `snapshot()`

Returns the latest ranked asset table to the frontend.

Used by:

- landing page
- dashboard
- research workspace

#### 5. `backtest()`

Builds a simple top-ranked portfolio backtest.

Current behavior:

- compute momentum ranks
- select top assets per date
- equal-weight the selected bucket
- compute the portfolio equity curve
- compute benchmark equity curve
- compute CAGR
- try to use `vectorbt` for Sharpe and max drawdown
- fall back to manual metrics if `vectorbt` is unavailable

This method is intentionally simple. It proves the path from factor generation to UI-ready performance output.

#### 6. `experiment_runs()`

Delegates to the MLflow gateway.

Purpose:

- show model lineage and latest experiment metadata in the UI

### External Gateways

File: `apps/api/app/services/external.py`

This file isolates third-party systems behind tiny adapters.

That is one of the most important architectural decisions in the repository.

Why:

- the research service should not know vendor-specific details
- integrations can fail independently without polluting the core domain logic
- moving from demo mode to production mode stays incremental

Current gateways:

#### `DuneGateway`

Responsibilities:

- request query results from Dune
- normalize varying column names
- return a consistent structure to the research layer
- fall back to demo rows if Dune is not configured

#### `SupabaseGateway`

Responsibilities:

- detect whether Supabase is configured
- report available platform features

Current state:

- it is a readiness layer, not yet a persistence layer

#### `MlflowGateway`

Responsibilities:

- connect to MLflow
- resolve the configured experiment
- pull recent runs
- normalize metrics and params
- return demo runs if MLflow is not configured

#### `platform_status()`

Provides one compact readiness payload to the frontend:

- is Dune configured
- how many sample rows are available
- is Supabase configured
- which Supabase features are expected
- is MLflow configured

That is useful for setup screens and operator visibility.

## Frontend Architecture

The frontend is a `Next.js` App Router application.

The frontend is not just a React view layer. It owns:

- route structure
- server/component split
- auth gating
- top-level navigation
- page composition
- UI rendering
- visualization composition

### Root Layout

File: `apps/web/src/app/layout.tsx`

Responsibilities:

- load global fonts
- load global styles
- apply metadata
- render the persistent navigation shell

This is the correct place for application-wide chrome and metadata, not for page-specific logic.

### Route Structure

Files:

- `apps/web/src/app/page.tsx`
- `apps/web/src/app/login/page.tsx`
- `apps/web/src/app/dashboard/page.tsx`
- `apps/web/src/app/research/page.tsx`

Current route responsibilities:

#### `/`

Public landing page.

Purpose:

- explain the product
- show the factor story
- preview analytics
- show the premium visual layer

#### `/login`

Authentication entry point.

Purpose:

- explain auth state
- show Supabase auth UI
- handle setup-mode redirects when auth is not configured yet

#### `/dashboard`

Protected dashboard route.

Purpose:

- show top-ranked assets
- show current factor distribution
- show backtest performance
- show latest experiment runs

#### `/research`

Protected research workspace route.

Purpose:

- show platform readiness
- show research-facing network view
- show experiment metadata

### Proxy-Based Route Protection

File: `apps/web/src/proxy.ts`

This is the entry point for route gating.

It delegates to:

- `apps/web/src/lib/supabase/middleware.ts`

Current protected paths:

- `/dashboard`
- `/research`

Behavior:

- if Supabase env is missing, protected routes redirect to `/login?mode=setup`
- if Supabase exists but the user is not authenticated, protected routes redirect to `/login?redirectedFrom=...`
- otherwise the request is allowed through

This is the right place for coarse route protection.

It keeps page files simpler and makes auth behavior consistent.

### Frontend Data Layer

File: `apps/web/src/lib/api.ts`

Responsibilities:

- define the API base URL
- fetch backend JSON
- return typed payloads
- fall back to demo data if the backend is unreachable

This is a very important boundary:

- components should not hardcode API URLs
- pages should not duplicate fetch logic
- demo fallback logic should live in one place

Related files:

- `apps/web/src/lib/demo-data.ts`
- `apps/web/src/types/research.ts`

Together they define:

- the frontend contract
- the fallback contract
- the API shape expected by the UI

### Supabase Integration Layer

Files:

- `apps/web/src/lib/supabase/client.ts`
- `apps/web/src/lib/supabase/server.ts`
- `apps/web/src/lib/supabase/middleware.ts`

Responsibilities are split carefully:

#### `client.ts`

Used in browser-side interactive code.

Example use:

- auth button handlers
- magic link requests
- OAuth initiation

#### `server.ts`

Used in server-side Next code.

Example use:

- reading the current authenticated user
- SSR-aware session access

#### `middleware.ts`

Used for auth and redirect decisions at the routing boundary.

This separation is the correct Next.js architecture for Supabase:

- browser auth logic in client helpers
- SSR auth reads in server helpers
- route protection in middleware/proxy

### UI Component Architecture

Files:

- `apps/web/src/components/nav-shell.tsx`
- `apps/web/src/components/auth-panel.tsx`
- `apps/web/src/components/hero.tsx`
- `apps/web/src/components/factor-distribution-chart.tsx`
- `apps/web/src/components/performance-chart.tsx`
- `apps/web/src/components/network-scene.tsx`

Each library has a deliberate job.

#### `Motion`

Used for:

- card motion
- hover behavior
- layout transitions

#### `GSAP`

Used for:

- cinematic hero sequencing
- timeline-style entrance animation

#### `D3`

Used for:

- factor bar chart
- performance chart

That is the right use of D3 here:

- not as the whole UI framework
- only where custom data visualization is needed

#### `Three.js` + `React Three Fiber`

Used for:

- the network/universe scene

That is the right use of 3D here:

- immersive, value-adding context
- not routine dashboard chrome

## End-to-End Data Flow

### Snapshot Flow

```text
Next.js page
  -> src/lib/api.ts:getResearchSnapshot()
  -> FastAPI /api/v1/research/snapshot
  -> ResearchService.snapshot()
  -> _feature_frame()
  -> Polars transforms
  -> Dune gateway join
  -> DuckDB ranking
  -> optional XGBoost blend
  -> JSON response
  -> typed frontend rendering
```

### Backtest Flow

```text
Next.js page
  -> src/lib/api.ts:getBacktest()
  -> FastAPI /api/v1/research/backtest
  -> ResearchService.backtest()
  -> Polars ranking and portfolio construction
  -> vectorbt analytics when available
  -> JSON response
  -> D3 performance chart
```

### Auth Flow

```text
User requests /dashboard or /research
  -> Next proxy
  -> Supabase middleware
  -> allow request or redirect to /login
```

### Experiment Flow

```text
Next.js page
  -> src/lib/api.ts:getExperiments()
  -> FastAPI /api/v1/research/experiments
  -> MlflowGateway.list_runs()
  -> JSON response
  -> dashboard/research table rendering
```

## Runtime Modes

### 1. Demo Mode

No external services configured.

Behavior:

- frontend still renders
- protected routes redirect to setup/login mode
- backend uses synthetic market history
- Dune gateway uses fallback data
- MLflow gateway uses fallback runs

This is the current zero-setup experience.

### 2. Local Research Mode

Only the API and frontend are configured locally.

Behavior:

- frontend calls real FastAPI endpoints
- backend computes factor and backtest responses locally
- external services may still fall back

This is the current best development mode.

### 3. Full Platform Mode

Supabase, Dune, and MLflow are configured.

Behavior:

- auth works
- protected research pages behave like a real product
- on-chain metrics come from Dune
- runs come from MLflow
- app platform features are backed by Supabase

## Environment Variables

Copy `.env.example` into:

- `apps/api/.env`
- `apps/web/.env.local`

### Backend Variables

- `APP_ENV`: backend environment label
- `CORS_ORIGINS`: allowed frontend origins
- `DUNE_API_KEY`: Dune API key
- `DUNE_QUERY_ID`: Dune query to use for on-chain payloads
- `SUPABASE_URL`: Supabase project URL
- `SUPABASE_ANON_KEY`: public anon key
- `SUPABASE_SERVICE_ROLE_KEY`: privileged server key
- `MLFLOW_TRACKING_URI`: MLflow tracking server
- `MLFLOW_EXPERIMENT_NAME`: MLflow experiment to read

### Frontend Variables

- `NEXT_PUBLIC_API_BASE_URL`: FastAPI base URL
- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: public frontend key

## Local Development

### Backend

```powershell
cd apps/api
python -m venv ..\..\.venv
..\..\.venv\Scripts\python -m pip install --upgrade pip
..\..\.venv\Scripts\python -m pip install -e .
..\..\.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```

### Frontend

```powershell
cd apps/web
npm.cmd install
npm.cmd run dev
```

### Important URLs

- frontend: `http://127.0.0.1:3000`
- backend docs: `http://127.0.0.1:8000/docs`
- backend health: `http://127.0.0.1:8000/health`

## What Is Already Implemented

- public landing page
- login page
- protected dashboard and research routes
- auth-ready Supabase SSR and route protection helpers
- factor ranking API
- backtest API
- experiment run API
- platform readiness API
- D3 chart layer
- Motion UI transitions
- GSAP hero animation
- React Three Fiber network scene

## What Is Still Intentionally Stubbed

The project is structurally complete, but some integrations are still represented as the simplest working version.

Current stubs or demo placeholders:

- synthetic price history instead of live market data
- demo Dune rows when Dune is not configured
- demo MLflow runs when MLflow is not configured
- Supabase readiness checks instead of persisted user data
- frontend fallback payloads when the API is offline

This is deliberate. The architecture is laid out first, then live systems can be plugged in one by one.

## Where New Work Should Go

### If you add real market data

Replace or extend:

- `apps/api/app/services/research.py`

Most likely by introducing:

- `apps/api/app/services/market_data.py`

### If you add Supabase persistence

Extend:

- `apps/api/app/services/external.py`
- `apps/web/src/lib/supabase/*`

Likely future domains:

- saved watchlists
- research notebooks
- alert rules
- strategy presets
- collaborative annotations

### If you add real model training

Extend:

- `apps/api/app/services/research.py`

Likely future split:

- `feature_engineering.py`
- `training.py`
- `inference.py`
- `registry.py`

### If you add more pages

Add them under:

- `apps/web/src/app`

Keep the current rule:

- public pages stay public
- research and private workspace routes stay protected

### If you add new visualizations

Use the current division of labor:

- `Motion` for UI movement
- `GSAP` for cinematic sequences
- `D3` for custom charts
- `React Three Fiber` for 3D scenes

## Recommended Next Architectural Upgrades

1. Replace synthetic prices with a real market data adapter
2. Move Dune query definitions into a dedicated query layer
3. Add Supabase-backed watchlists and saved research states
4. Add MLflow model registration and model version promotion
5. Introduce background jobs for scheduled factor refreshes
6. Add realtime updates for run status and alerts
7. Split research service into smaller domain modules as complexity grows

## Mental Model

If you only remember one thing about this repository, remember this:

- `apps/web` is the product surface
- `apps/api` is the quant engine
- external systems are adapters, not the core of the app
- the architecture is designed so demo mode, local mode, and full production mode all share the same shape

That is the proper project structure for this codebase.
