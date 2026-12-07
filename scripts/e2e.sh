#!/usr/bin/env bash
set -euo pipefail

project=research-atlas-e2e
compose=(docker compose -p "$project" -f docker-compose.yml -f docker-compose.e2e.yml)
cleanup() { "${compose[@]}" down --volumes; }
trap cleanup EXIT

"${compose[@]}" up --build -d --wait
ATLAS_WEB_URL=http://127.0.0.1:13000 npm --prefix frontend run test:e2e
