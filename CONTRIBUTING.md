# Contributing

Thanks for helping with Research Atlas. Bug reports, fixes, docs and new rankers are all welcome.

## Before you start

- For anything larger than a small fix, open an issue first so we can agree on the approach.
- Issues labelled [good first issue](https://github.com/RyGuy108/research-atlas/labels/good%20first%20issue) are a good place to begin.
- Read [DESIGN.md](DESIGN.md) before changing the interface, and [PRODUCT.md](PRODUCT.md) for who the app is for.

## Set up

Follow [Run locally](README.md#run-locally). You need Docker, or Python 3.12+, Node.js, PostgreSQL and Redis. No API key is needed to develop: the browser tests use offline fixtures.

## Check your change

```bash
make check        # lint, types and tests for backend and frontend
./scripts/e2e.sh  # browser tests against the full stack
```

Add or update tests for behaviour you change. Pull requests run the same checks in CI.

## Pull requests

- Keep each pull request to one change, with a short description of what changed and why.
- Include a screenshot for visible interface changes.
- Never commit secrets. Configuration goes in `.env`, which is ignored.

By contributing, you agree that your work is released under the [MIT License](LICENSE) and that you will follow the [Code of Conduct](CODE_OF_CONDUCT.md).
