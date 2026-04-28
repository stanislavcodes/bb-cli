# BB CLI Env-File Auth (VPS-First) Design

**Date:** 2026-03-24
**Status:** Approved

## Goal

Remove keyring-based auth completely and switch to an env-file-only authentication model suitable for headless VPS environments.

## Decisions

- Remove keyring usage (`keytar`) and interactive secret prompts.
- Default credentials file path: `/etc/bb-cli/credentials.env`.
- Optional file override via `BB_CREDENTIALS_FILE`.
- File format remains env-style:

```env
BITBUCKET_EMAIL=you@example.com
BITBUCKET_API_TOKEN=your-api-token
```

- Resolution order:
  1. Credentials file (`BB_CREDENTIALS_FILE` override, else default path)
  2. Process environment variables fallback (`BITBUCKET_EMAIL`, `BITBUCKET_API_TOKEN`)

## CLI changes

- Keep `bb auth status`.
- Remove `bb auth login` and `bb auth logout` commands.

## Security guidance

Recommend root-owned credentials file with strict permissions on VPS:

```bash
sudo chown root:root /etc/bb-cli/credentials.env
sudo chmod 600 /etc/bb-cli/credentials.env
```

## Validation

- Require both `BITBUCKET_EMAIL` and `BITBUCKET_API_TOKEN` together.
- Clear errors for missing or partial configuration.
- Unit tests cover env parsing, file parsing, resolution order, and auth status behavior.
