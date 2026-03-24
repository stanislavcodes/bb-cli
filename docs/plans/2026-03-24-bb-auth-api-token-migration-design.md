# BB CLI Auth Migration to Bitbucket API Tokens (Design)

**Date:** 2026-03-24
**Status:** Approved

## Goal

Migrate bb CLI authentication from deprecated Bitbucket app passwords to API tokens for all auth and PR flows.

## Scope

- Replace credential model with API token-based auth.
- Keep secure OS keyring storage as primary local auth path.
- Keep environment fallback using `BITBUCKET_API_TOKEN`.
- Remove app-password usage from code paths and docs.

## Decisions

- Use `Authorization: Bearer <token>` for Bitbucket API calls.
- `bb auth login` prompts only for API token.
- Login validation resolves authenticated username and stores it as metadata.
- `bb auth status` reports source (`env` or `keyring`) and username when available.
- Legacy env vars (`BITBUCKET_USERNAME`, `BITBUCKET_APP_PASSWORD`) are rejected with migration guidance.

## Error handling

- Missing creds: `Run bb auth login or set BITBUCKET_API_TOKEN`
- Invalid token/scopes: authentication failure with status code
- Legacy stored keyring payload with app password: explicit migration error

## Tests

- Update env parsing tests for token-based input.
- Update auth service tests for token resolution, login, and status.
- Keep existing payload build and smoke tests.
