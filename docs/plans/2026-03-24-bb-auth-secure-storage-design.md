# BB CLI Secure Auth (Linux Keyring) Design

**Date:** 2026-03-24
**Status:** Approved

## Goal

Add secure local authentication to `bb` with OS-native credential storage, plus environment-variable fallback for transition.

## Decisions

- **Auth UX:** fully interactive `bb auth login` (no flags)
- **Platform scope:** Linux-only for now
- **Secure store backend:** `keytar` with Linux Secret Service/libsecret
- **Credential model:** single local account
- **Fallback:** keep `BITBUCKET_USERNAME` + `BITBUCKET_APP_PASSWORD` support

## Commands

- `bb auth login`
  - prompt username + hidden app password
  - validate via `GET https://api.bitbucket.org/2.0/user`
  - store in keyring
- `bb auth status`
  - report logged-in state and source (`env` or `keyring`)
- `bb auth logout`
  - remove stored keyring credentials
- `bb pr create`
  - resolve credentials from env first, then keyring

## Storage

- service: `bb-cli.bitbucket`
- account: `default`
- secret payload (JSON):

```json
{ "username": "alice", "appPassword": "xxxx" }
```

## Error handling

- Missing keyring service -> actionable message about libsecret/Secret Service
- Invalid Bitbucket credentials -> authentication failure message
- No credentials for PR create -> instruct user to run `bb auth login`
- Corrupt stored payload -> instruct user to run `bb auth logout` then `bb auth login`
- Logout with no stored creds -> non-fatal "Already logged out"

## Testing scope

- unit tests for auth service behavior (resolve/login/status/logout)
- unit tests for env fallback parsing
- existing CLI/help and README smoke tests retained
