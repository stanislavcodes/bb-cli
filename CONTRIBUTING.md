# Contributing to bb-cli

## Setup

```bash
# Install dependencies
npm install

# Build
npm run build

# Run tests
npm test

# Watch mode for tests
npm run test:watch
```

## Development

Run the CLI locally without building:

```bash
npm run dev -- pr list
```

## Project structure

```
src/
  cli.ts          # CLI commands (brocli-based)
  env.ts          # Credentials resolution
  git.ts          # Git remote / branch helpers
  bitbucket.ts    # Bitbucket Cloud API client
  types.ts        # Shared TypeScript interfaces
  index.ts        # Entry point
skills/bb-cli/    # pi agent skill definition
tests/            # Unit + smoke tests
```

## Pull requests

- Run `npm test` before opening a PR
- Keep commits focused and descriptive
- Follow existing code style (strict TypeScript, no `any`)

## Reporting issues

Include:
- `bb --version` output
- The command you ran
- Expected vs actual behavior
- Any relevant error output
