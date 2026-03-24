# bb-cli

Minimal local TypeScript CLI for Bitbucket pull requests using `@drizzle-team/brocli`.

## Prerequisites

- Node.js 20+
- npm
- Bitbucket Cloud account with App Password permissions to create PRs
- Linux keyring service (Secret Service/libsecret, e.g. GNOME Keyring or KWallet)

## Setup

```bash
npm install
```

## Authentication (recommended)

Use secure OS-native storage:

```bash
npm run dev -- auth login
npm run dev -- auth status
npm run dev -- auth logout
```

`auth login` prompts for username and app password, validates credentials, then stores them in your Linux keyring.

## Environment fallback (optional)

For transition compatibility, env variables still work:

```env
BITBUCKET_USERNAME=your-username
BITBUCKET_APP_PASSWORD=your-app-password
```

If both are set, env values take precedence over stored keyring credentials.

## Usage

Run with tsx in development:

```bash
npm run dev -- pr create --title "TECH-123: Fix invoice totals" --dest main
```

Optional description:

```bash
npm run dev -- pr create --title "TECH-123: Fix invoice totals" --description "Fix edge-case rounding" --dest main
```

### What the command does

`bb pr create` (example: `bb pr create --title "TECH-123: Fix invoice totals" --dest main`):
- reads current git branch as source
- parses `origin` remote to derive Bitbucket workspace and repo slug
- resolves auth from env or secure keyring
- calls Bitbucket Cloud REST API to create the PR
- prints resulting PR URL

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

## Manual verification

1. Checkout your feature branch.
2. Push branch to origin.
3. Run `npm run dev -- auth login` and enter credentials.
4. Run `npm run dev -- pr create --title "Test PR" --dest main`.
5. Confirm printed PR URL opens the created pull request.
