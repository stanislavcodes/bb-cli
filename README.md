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

### What the command does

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
```

Alternative (without symlink):

```bash
npm run build
npm install -g .
```
