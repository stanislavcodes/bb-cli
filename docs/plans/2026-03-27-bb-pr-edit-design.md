# BB CLI PR Edit Command Design

**Date:** 2026-03-27
**Status:** Approved

## Goal

Add a `bb pr edit` command that mimics the core `gh pr edit` UX for the current repository, allowing users to update a pull request title, body, and draft state.

## Scope

### In scope

- `bb pr edit [<number>|<url>|<branch>]`
- `--title`, alias `-t`
- `--body`, alias `-b`
- `--draft`
- `--ready`
- Current-repository-only selector resolution
- Current-branch resolution when no selector is provided
- Clear CLI validation and user-facing errors

### Out of scope

- Cross-repository URL resolution
- Interactive editor or prompt mode
- Labels, reviewers, assignees, milestones, or project editing
- Automatic ambiguity resolution when multiple PRs match a branch

## Command UX

The new command will follow this shape:

```bash
bb pr edit [<number>|<url>|<branch>] [--title "..."] [--body "..."] [--draft] [--ready]
```

Examples:

```bash
bb pr edit 23 --title "TECH-123: Fix totals" --body "Updated implementation details"
bb pr edit --draft
bb pr edit feature/tech-123 --ready
bb pr edit https://bitbucket.org/workspace/repo/pull-requests/23 --title "Retitle PR"
```

Behavior:

- No selector: resolve the PR belonging to the current git branch.
- Numeric selector: treat as PR id.
- URL selector: parse PR id from a Bitbucket PR URL and require the URL to belong to the current repo.
- Non-numeric, non-URL selector: treat as a source branch name in the current repo.

## Selector Resolution Rules

Resolution happens only within the current repository derived from the local `origin` remote.

### No selector

- Read the current branch from git.
- List open PRs for the current repo.
- Filter by source branch name.

### Branch selector

- List open PRs for the current repo.
- Filter by source branch name.

### Numeric selector

- Parse as a positive integer PR id.
- Fetch that PR directly.

### URL selector

- Parse workspace, repo slug, and PR id from the URL.
- Verify workspace and repo slug match the current repo.
- Fetch the PR directly by id.

### Ambiguity policy

For branch-based resolution (`bb pr edit` with no selector or branch selector):

- 0 matches: error
- 1 match: use it
- 2+ matches: error and require explicit PR id

This preserves predictability and avoids silently editing the wrong PR.

## Validation Rules

The command must fail fast before any network mutation if:

- none of `--title`, `--body`, `--draft`, `--ready` are provided
- both `--draft` and `--ready` are provided
- PR id is not a positive integer
- URL points to a different repository than the current one

If the resolved PR is not open, the command should fail with a clear message because Bitbucket only allows mutating open PRs.

## API Design

Bitbucket Cloud supports updating a PR with:

- `PUT /repositories/{workspace}/{repo_slug}/pullrequests/{pull_request_id}`

The request payload will be partial and include only explicitly requested changes:

- `--title` -> `title`
- `--body` -> `description`
- `--draft` -> `draft: true`
- `--ready` -> `draft: false`

This preserves existing PR data that the user did not ask to change, and it allows `--body ""` to intentionally clear the PR description.

## Code Organization

### `src/cli.ts`

Add the new `edit` subcommand under `pr`.

Responsibilities:

- parse flags and optional selector
- validate mutually exclusive flags and required mutation input
- resolve the target PR from id, URL, branch, or current branch
- ensure only open PRs are mutated
- call the Bitbucket update helper
- print a success message

Small helper functions in `src/cli.ts` should keep parsing and validation testable without requiring full command integration tests.

### `src/bitbucket.ts`

Add:

- `bitbucketPut()`
- `buildUpdatePullRequestPayload()`
- `updatePullRequest()`

These will mirror the existing create/approve helpers and reuse the current auth model.

### `src/types.ts`

Add:

- `PullRequestUpdateInput`
- `description?: string` on `BitbucketPullRequest`
- `draft?: boolean` on `BitbucketPullRequest`

## Output

On success:

- prefer URL output when available: `PR updated: <url>`
- otherwise: `PR #<id> updated.`

This matches the current style used by `bb pr create`.

## Error Messages

Planned user-facing errors:

- `Nothing to edit. Provide at least one of --title, --body, --draft, or --ready.`
- `--draft and --ready cannot be used together.`
- `Invalid pull request id: <value>. Use a positive integer.`
- `Pull request URL must belong to the current repository.`
- `No open pull request found for branch <branch>.`
- `Multiple open pull requests found for branch <branch>. Pass a pull request id instead.`
- `Only open pull requests can be edited.`

Bitbucket API failures should continue to surface via the existing `Bitbucket API error: <status> <body>` format.

## Testing Strategy

### Unit tests

`tests/unit/bitbucket.test.ts`

- verify update payload generation for:
  - title only
  - body only
  - draft true
  - draft false
  - combined edits
  - empty body string preservation

`tests/unit/cli.test.ts`

- selector parsing:
  - no selector
  - numeric selector
  - PR URL selector
  - branch selector
- validation:
  - no mutation flags
  - conflicting `--draft` and `--ready`
  - invalid PR URL repo mismatch
- branch match resolution:
  - zero matches
  - single match
  - multiple matches

### Smoke/docs coverage

Update `README.md` examples and command descriptions so the command is discoverable and consistent with the rest of the CLI.

## Recommended Implementation Approach

Use lightweight selector resolution in `src/cli.ts` plus a focused update helper in `src/bitbucket.ts`.

This keeps the change small, matches the current codebase structure, and leaves room to extract shared selector logic later if more PR commands adopt the same selector UX.
