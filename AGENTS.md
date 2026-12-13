# Project instructions

Read `PROJECT_MEMORY.md` before changing the pipeline or API. The root
`README.md` and `DEPLOYMENT.md` describe the product and operations.

## Work here

- Backend entry point: `backend/app/main.py`; routes: `backend/app/api/routes/`.
- Read `DESIGN.md` before changing the UI; it sets the colours, type and
  layout rules.
- Frontend routes: `frontend/src/app/` (`/` library, `/reviews/[searchId]`,
  `/jobs/[jobId]`); review UI: `frontend/src/components/review-workspace.tsx`.
- Local stack: `docker compose up --build`; without Docker, follow the two
  terminal setup in `README.md`.
- Run `~/Documents/dotfiles/scripts/verify-project.py` from this root before
  claiming a change is ready. `.agentic/checks.toml` lists the local checks.
- For user-facing changes, exercise the affected flow and report what was seen.

## Local conventions

- Keep paid OpenAI extraction and synthesis opt-in. Tests must use fakes or
  mocks and must not require a live API key.
- Preserve the existing CI checks in `.github/workflows/ci.yml` when changing
  the local verification manifest.
