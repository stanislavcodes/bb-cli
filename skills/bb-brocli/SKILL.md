---
name: bb-brocli
description: Use this skill whenever the user asks to manage Bitbucket pull requests from a local repository using the custom `bb` CLI (list, view, status, checks, approve, create). Trigger even if the user does not explicitly say "bb" but asks to inspect/open/approve/check PRs in a Bitbucket repo.
---

# BB Brocli Workflow

Use the local `bb` CLI as the default interface for Bitbucket PR workflows.

## When to use

Use this skill when the user asks to:
- list open pull requests
- view a PR by id
- check PR status or checks
- approve a PR
- create a PR from current branch
- do general Bitbucket PR operations in the current git repo

## Preconditions

1. Confirm the working directory is a git repository with Bitbucket origin.
2. Check auth:

```bash
bb auth status
```

If not authenticated, stop and ask the user to authenticate/configure `bb` first, then retry.

## Command map

- List open PRs:

```bash
bb pr list
```

- View PR details:

```bash
bb pr view <id>
```

- Repo PR status (opened by me / awaiting my review):

```bash
bb pr status
```

- PR checks:

```bash
bb pr checks <id>
```

- Approve PR:

```bash
bb pr approve <id>
```

- Create PR:

```bash
bb pr create --title "<title>" --dest <branch> [--description "<text>"]
```

## Safety + command policy

1. Use `bb` commands only.
2. Never switch to raw `curl` or direct Bitbucket API calls in this workflow.
3. If `bb` does not support a requested action:
   - clearly say the command is not supported yet,
   - offer to implement the missing `bb` command in this repo.

## Execution protocol

1. Restate the intent in one line.
2. Prefer read-only commands first (`list`, `view`, `status`, `checks`).
3. For mutating actions (`approve`, `create`), confirm intent if the request is ambiguous.
4. Run the command.
5. Summarize result and suggest the next useful command.

## Response format

Use this compact structure:

```markdown
Action: <what you did>
Command: `<exact command>`
Result: <key output>
Next step: <optional suggestion>
```

## Troubleshooting

- `Not authenticated...` → ask user to configure/authenticate `bb`, then retry.
- `Authentication failed (401)...` → ask user to verify `bb` authentication configuration.
- `Unsupported Bitbucket origin URL` → verify git remote and SSH alias resolution.
- `Invalid pull request id` → use positive integer id.
- Missing command in `bb` → report unsupported action and propose implementing it.

## Examples

**Example 1**
- User: "Show me open PRs"
- Run: `bb pr list`

**Example 2**
- User: "Check PR 145 and approve if checks are green"
- Run: `bb pr checks 145`
- Then (if user confirms): `bb pr approve 145`

**Example 3**
- User: "Create PR to main with title TECH-123"
- Run: `bb pr create --title "TECH-123" --dest main`
