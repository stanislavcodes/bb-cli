# bb-cli

Minimal local TypeScript CLI for Bitbucket pull requests using `@drizzle-team/brocli`.

## Prerequisites

- Node.js 20+
- npm
- Bitbucket Cloud account with App Password permissions to create PRs

## Setup

```bash
npm install
```

## Environment

Create a local env file (or export vars in shell):

```env
BITBUCKET_USERNAME=your-username
BITBUCKET_APP_PASSWORD=your-app-password
```

## Usage

Run with tsx in development:

```bash
BITBUCKET_USERNAME=you BITBUCKET_APP_PASSWORD=xxxx npm run dev -- pr create --title "TECH-123: Fix invoice totals" --dest main
```

Optional description:

```bash
npm run dev -- pr create --title "TECH-123: Fix invoice totals" --description "Fix edge-case rounding" --dest main
```

### What the command does

`bb pr create` (example: `bb pr create --title "TECH-123: Fix invoice totals" --dest main`):
- reads current git branch as source
- parses `origin` remote to derive Bitbucket workspace and repo slug
- calls Bitbucket Cloud REST API to create the PR
- prints resulting PR URL

## Build

```bash
npm run build
```

## Manual verification

1. Checkout your feature branch.
2. Push branch to origin.
3. Set `BITBUCKET_USERNAME` and `BITBUCKET_APP_PASSWORD`.
4. Run `npm run dev -- pr create --title "Test PR" --dest main`.
5. Confirm printed PR URL opens the created pull request.
