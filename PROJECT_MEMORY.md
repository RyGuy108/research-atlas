# Project memory

## Purpose and users

Research Atlas helps a researcher discover papers, compare ranking results,
inspect evidence-backed notes, and explore a landscape of related papers.
The home page (`frontend/src/components/library.tsx`) starts a search and
lists saved reviews; each review opens at `/reviews/[searchId]` (or
`/jobs/[jobId]` while a pipeline runs) in
`frontend/src/components/review-workspace.tsx`, with Papers, Notes, Map and
Evaluate tabs. `README.md` has the product overview and local run commands.

## Architecture and entry points

- `backend/app/main.py` assembles FastAPI, middleware, routes, and the pipeline
  job manager. `backend/app/api/router.py` registers search, job, evaluation,
  health, and metrics routes under `/api/v1`.
- `GET /api/v1/searches` lists saved searches, newest first, for the library.
- `backend/app/services/search_service.py` queries providers concurrently,
  normalizes and deduplicates papers, ranks candidates, and persists results.
  `backend/app/services/pipeline_runner.py` coordinates discovery, extraction,
  and landscape synthesis for asynchronous jobs.
- `backend/app/db/` manages SQLAlchemy sessions and persistence; migrations
  live in `backend/migrations/`. `backend/app/core/config.py` defines settings.
- `frontend/src/lib/api.ts` defines the typed API client contract; components
  in `frontend/src/components/` render the workspace and evidence views.
- `docker-compose.yml` defines the local stack. `DEPLOYMENT.md` describes the
  production topology and release checks.

## Run and verify

- Python 3.12 or newer is required. Install backend development dependencies
  in `backend/.venv`; install frontend dependencies with `npm ci` in `frontend`.
- `make check` runs backend Ruff, mypy, pytest, then frontend ESLint, TypeScript,
  Vitest, and a production Next.js build. `.agentic/checks.toml` declares those same
  commands separately so failures have focused evidence.
- `.github/workflows/ci.yml` runs those checks on pull requests and `main`,
  plus both Docker image builds. Local checks do not replace CI.
- Start the stack with `docker compose up --build`. Live provider searches need
  network access; extraction and synthesis use the opt-in OpenAI API key.

## Decisions and constraints

- The default keyword ranking path works without the optional ML extra;
  `backend/app/core/config.py` defines the cross-encoder toggle. The reason
  for the original model choice is not recorded here.
- Without `REDIS_URL`, job state remains in the API process for local use;
  `backend/app/main.py` selects the manager and `docker-compose.yml` defines
  Redis and a worker.
- Keep `.env` and API keys outside Git; `.env.example` lists configuration.

## Known pitfalls

- The local backend check assumes `backend/.venv` exists. Install
  `pip install -e '.[dev]'` in that environment if it is missing.
- The landscape stage needs at least two successful paper extractions; see
  `backend/app/services/landscape_service.py`.
- A stale `frontend/.next/cache/turbopack` caused a local build to fail with a
  missing `.sst` file. Move `.next` aside and rebuild if this recurs.
