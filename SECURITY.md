# Security

## Supported versions

Security fixes go to the `main` branch and the newest release.

## Reporting a problem

Please do not open a public issue for a security problem. Report it privately through [GitHub's security advisories](https://github.com/RyGuy108/research-atlas/security/advisories/new) with steps to reproduce and the affected version.

## Running your own copy

- Keep `OPENAI_API_KEY`, `OPENALEX_API_KEY` and `WRITE_API_KEY` in `.env` or your platform's secret store, never in a `NEXT_PUBLIC_*` variable.
- Set `CORS_ORIGINS` to your exact frontend origins.
- A public deployment has no user accounts yet. See [DEPLOYMENT.md](DEPLOYMENT.md) before exposing one to the internet.
