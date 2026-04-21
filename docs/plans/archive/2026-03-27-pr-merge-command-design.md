# BB CLI `pr merge` Command Design

**Date:** 2026-03-27
**Status:** Approved

## Goal

Add `bb pr merge <id>` to merge a pull request immediately from the current repository context.

## Decisions

- Command: `bb pr merge <id>`
- Merge behavior: immediate (non-interactive)
- Scope: allow merging any PR the authenticated user is permitted to merge
- No merge strategy flags in this iteration (YAGNI)

## API approach

- Use Bitbucket Cloud endpoint:
  - `POST /2.0/repositories/{workspace}/{repo_slug}/pullrequests/{id}/merge`
- Reuse existing auth and request helpers in `src/bitbucket.ts`

## CLI behavior

1. Parse positional PR id and validate positive integer.
2. Resolve workspace/repo from git origin.
3. Resolve auth via existing env-file/env logic.
4. Call merge API.
5. Print success message and merged PR URL if available.

## Error handling

Pass through existing API error formatting:

- `Bitbucket API error: <status> <body>`

This preserves actionable server responses for conflicts, permissions, and mergeability issues.
