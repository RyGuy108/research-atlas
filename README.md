# Research Atlas

![Research Atlas, showing saved reviews and a new search](docs/screenshot.png)

Research Atlas searches arXiv and OpenAlex, ranks and deduplicates papers, and turns a selected set of results into a research landscape. Saved searches can also be used to compare ranking methods against human relevance judgments.

## Screenshots

These were captured from the real frontend, API, worker, PostgreSQL and Redis running with `APP_ENV=test` and `OFFLINE_DEMO=true`, so the papers, notes and themes come from the repo's offline test fixtures, not from live arXiv, OpenAlex or OpenAI calls. To reproduce them, start the manual demonstration stack described under [Reproduce the browser flow without paid APIs](#reproduce-the-browser-flow-without-paid-apis).

![Home page with the search form and saved reviews](docs/images/library.png)

1. **Research topic:** the question or field to search arXiv and OpenAlex for.
2. **Search options:** ranking method, earliest year, candidate pool size, and whether to run all stages (notes and map) on the top papers.
3. **Saved reviews:** every finished search with its date, paper count, ranker and how far it got; each row reopens the review.
4. **Status legend:** papers only, notes taken, or mapped.

![Review page on the Papers tab](docs/images/review-papers.png)

1. **Pipeline:** the four stages (discover, rerank, extract, map) and what each used for this review.
2. **Tabs:** Papers, Notes, Map and Evaluate for the same saved review.
3. **Search diagnostics:** 4 papers retrieved, 3 left after deduplication, the ranker used and the time taken.
4. **Ranker fallback notice:** the cross-encoder was not available, so the keyword baseline ranked the papers.
5. **Ranked paper:** title, authors, year, source, citations, abstract and the ranking score.

![Review page on the Notes tab with evidence expanded](docs/images/review-notes.png)

1. **Paper:** each shortlisted paper with its tags; Evidence expands its notes.
2. **Evidence-linked notes:** problem, method, result and contribution, each with the exact quote from the abstract it rests on.
3. **Re-run extraction:** choose how many papers to read and run the OpenAI extraction again.

![Review page on the Map tab](docs/images/review-map.png)

1. **Reading map:** papers placed by theme, with dashed links between similar work.
2. **Paper inspector:** the selected paper's theme fit and notes.
3. **Map legend:** theme colors, paper rank markers and the similar-work line.
4. **Themes:** each theme with a short summary and its paper count.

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
