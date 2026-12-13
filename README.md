# Research Atlas

![Research Atlas, showing saved reviews and a new search](docs/screenshot.png)

Research Atlas searches arXiv and OpenAlex, ranks and deduplicates papers, and turns a selected set of results into a research landscape. Saved searches can also be used to compare ranking methods against human relevance judgments.

## How it works

The [Next.js frontend](frontend) submits jobs to a [FastAPI backend](backend). A Python worker takes jobs from Redis, queries the providers, and writes progress that the API streams back via server-sent events. PostgreSQL stores canonical papers, provider IDs, results, extractions, and saved landscapes. Extraction and synthesis with OpenAI are opt-in. Relevance judgments are evaluated using Recall@K, reciprocal rank, and nDCG.

## Who pays for what

Research Atlas is self-hosted. Search, ranking, saved reviews and evaluation work with no paid service. Reading papers and drawing the map use OpenAI and are optional: add your own `OPENAI_API_KEY` to `.env`, and those calls are billed to your account.

## Run locally

Install Docker with Compose and run these commands from the repository root.

```bash
cp -n .env.example .env
docker compose up --build
```

Open the [web app](http://localhost:3000) or [API documentation](http://localhost:8000/docs). Compose starts PostgreSQL and Redis, applies migrations, and starts the API, worker, and web app. See [`.env.example`](.env.example) for optional provider, model, and API settings.

For local development without Docker, use Python 3.12+ and Node.js. For persisted searches and background workers, run PostgreSQL and Redis separately, configure `DATABASE_URL` and `REDIS_URL` in the backend environment, run `make migrate` after installing the backend, and start `python -m app.worker` in a separate terminal with the same environment.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -e '.[dev]'
uvicorn app.main:app --reload
```

Run the frontend in a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

See [Deployment](DEPLOYMENT.md) for production configuration and operations.

## Verify

```bash
make check
```

### Reproduce the browser flow without paid APIs

The browser suite uses a separate Docker Compose project with PostgreSQL, Redis, the real API and worker, and a test-only set of paper, extraction, and synthesis fixtures. It exercises a complete queued search, progress, merged duplicate papers, a saved review that reopens with its notes and map after refresh, a reconnect to a running job after refresh, and a provider error followed by a retry. `OFFLINE_DEMO` is accepted only with `APP_ENV=test`; the suite never calls a paid model or a live paper provider.

```bash
cd frontend && npm ci && npx playwright install chromium && cd ..
./scripts/e2e.sh
```

The script uses loopback ports 13000 and 18000 and removes its own containers and volumes on exit. GitHub Actions runs the same script in the `browser` CI job and uploads Playwright traces when it fails. For a manual demonstration, start the isolated stack with `docker compose -p research-atlas-e2e -f docker-compose.yml -f docker-compose.e2e.yml up --build -d --wait`, open <http://127.0.0.1:13000>, and search for “How do researchers evaluate deception in multi-agent systems?” with **Run all stages** selected. The result URL can be bookmarked and reopened. Append `[provider-error]` to the topic to see partial results from an offline provider error, then remove the marker and search again. Stop the manual stack with the same Compose files and `down --volumes`.

## Contributing

Contributions are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md), and read [DESIGN.md](DESIGN.md) before changing the interface. Report security problems as described in [SECURITY.md](SECURITY.md). Research Atlas is released under the [MIT License](LICENSE).
