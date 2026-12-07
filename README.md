# Research Atlas

Research Atlas searches arXiv and OpenAlex, ranks and deduplicates papers, and turns a selected set of results into a research landscape. Saved searches can also be used to compare ranking methods against human relevance judgments.

## How it works

The [Next.js frontend](frontend) submits jobs to a [FastAPI backend](backend). A Python worker takes jobs from Redis, queries the providers, and writes progress that the API streams back via server-sent events. PostgreSQL stores canonical papers, provider IDs, results, extractions, and saved landscapes. Extraction and synthesis with OpenAI are opt-in. Relevance judgments are evaluated using Recall@K, reciprocal rank, and nDCG.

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

In another terminal, run `cd frontend && npm ci && npm run dev` from the repository root. Run `make check` for local verification. See [Deployment](DEPLOYMENT.md) for production configuration and operations.
