# bb-cli

Minimal local TypeScript CLI for Bitbucket pull requests using `@drizzle-team/brocli`.

## Prerequisites

- Node.js 20+
- npm
- Bitbucket Cloud account with scoped API token permissions to create PRs

## Setup

```bash
npm install
```

## Authentication model (env-file only)

This CLI reads credentials from an env-style file (default path):

- `/etc/bb-cli/credentials.env`

Override path (optional):

- `BB_CREDENTIALS_FILE=/custom/path/credentials.env`

Credentials file format:

```env
BITBUCKET_EMAIL=you@example.com
BITBUCKET_API_TOKEN=your-api-token
```

Required token scopes:
- `read:user:bitbucket`
- `read:repository:bitbucket`
- `read:pullrequest:bitbucket`
- `write:pullrequest:bitbucket`

When creating the token in Atlassian, make sure the application is **Bitbucket**.

## Recommended VPS credential setup

```bash
sudo mkdir -p /etc/bb-cli
sudo tee /etc/bb-cli/credentials.env >/dev/null <<'EOF'
BITBUCKET_EMAIL=you@example.com
BITBUCKET_API_TOKEN=your-api-token
EOF
sudo chown root:root /etc/bb-cli/credentials.env
sudo chmod 600 /etc/bb-cli/credentials.env
```

## Optional process env fallback

If credentials file is missing, `bb` falls back to shell env vars:

```bash
export BITBUCKET_EMAIL=you@example.com
export BITBUCKET_API_TOKEN=your-api-token
```

## Auth command

```bash
bb auth status
```

Shows whether credentials were loaded from file or process env.

## Usage

Run with tsx in development:

```bash
npm run dev -- pr create --title "TECH-123: Fix invoice totals" --dest main
```

Optional description:

```bash
npm run dev -- pr create --title "TECH-123: Fix invoice totals" --description "Fix edge-case rounding" --dest main
```

List open pull requests:

```bash
npm run dev -- pr list
```

View pull request details:

```bash
npm run dev -- pr view 123
```

Show repository pull request status (opened by me / awaiting my review):

```bash
npm run dev -- pr status
```

Show pull request checks:

```bash
npm run dev -- pr checks 123
```

Approve a pull request:

```bash
npm run dev -- pr approve 123
```

Merge a pull request:

```bash
npm run dev -- pr merge 123
```

Merge a pull request with an explicit strategy:

```bash
npm run dev -- pr merge 123 --merge-strategy squash
```

Edit a pull request by id:

```bash
npm run dev -- pr edit 123 --title "TECH-123: Fix invoice totals" --body "Updated PR body"
```

Mark the current branch PR as draft:

```bash
npm run dev -- pr edit --draft
```

Mark a branch-matched PR as ready:

```bash
npm run dev -- pr edit feature/tech-123 --ready
```

### What the commands do

`bb pr create` (example: `bb pr create --title "TECH-123: Fix invoice totals" --dest main`):
- reads current git branch as source
- parses `origin` remote to derive Bitbucket workspace and repo slug (supports SSH aliases from `~/.ssh/config`)
- resolves auth from credentials file or env
- calls Bitbucket Cloud REST API to create the PR
- prints resulting PR URL

`bb pr list`:
- parses `origin` remote to derive Bitbucket workspace and repo slug (supports SSH aliases from `~/.ssh/config`)
- resolves auth from credentials file or env
- lists open PRs as readable lines: `#id title (source -> destination) <url>`

`bb pr view <id>`:
- fetches detailed PR info for a single PR id
- prints title, state, author, branches, URL, and raw markdown description

`bb pr status` (current repository):
- fetches your user identity
- lists open PRs opened by you
- lists open PRs not yet approved by you

`bb pr checks <id>`:
- resolves source commit for the PR
- prints commit build/check statuses for that commit

`bb pr approve <id>`:
- sends PR approval for the given id

`bb pr merge <id>`:
- merges the PR immediately
- defaults to closing the source branch after merge
- supports `--close-source-branch` (enabled by default)
- supports `--merge-strategy <strategy>` to pass a Bitbucket merge strategy
- prints merged PR URL when available

`bb pr edit [<number>|<url>|<branch>]`:
- resolves the pull request in the current repository
- supports title/body changes and draft/ready toggling
- errors on ambiguous branch matches and cross-repo URLs

## Build

```bash
npm run build
```

## Global install on your machine

From this project directory, install a global symlink:

```bash
npm run build
npm link
```

Then run from any Bitbucket repo:

```bash
bb --help
bb auth status
bb pr create --title "TECH-123: Fix invoice totals" --dest main
bb pr edit 123 --title "TECH-123: Fix invoice totals" --body "Updated PR body"
```

Alternative (without symlink):

```bash
npm run build
npm install -g .
```

## Local copy of agent skill (`bb-brocli`)

The skill source of truth is stored in this repo at:

- `skills/bb-brocli/SKILL.md`
- `skills/bb-brocli/evals/evals.json`

Sync commands:

```bash
# Pull current global skill into project
npm run skill:pull

# Push project skill to global skills location
npm run skill:push
```

By default, sync targets:

- `$HOME/.agents/skills/bb-brocli`

Override with:

```bash
BB_GLOBAL_SKILL_DIR=/custom/path npm run skill:push
```

## Local development with Git Worktrees

Use `.worktrees` folder for git worktrees to avoid polluting main repo with multiple branches:

```bashgit worktree add .worktrees/feature-branch feature-branch
cd .worktrees/feature-branch
# work on feature branch here...
```
