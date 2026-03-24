# Bitbucket CLI (brocli) Minimal TypeScript Project Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Create a minimal local `bb` CLI in TypeScript using `drizzle-team/brocli` that can create Bitbucket pull requests from the current git repository.

**Architecture:** Build a small command-driven Node.js CLI with `brocli` for argument parsing, a thin Bitbucket REST client module for API calls, and a git utility layer to infer source branch/repo context. Keep authentication simple with environment variables (`BITBUCKET_USERNAME`, `BITBUCKET_APP_PASSWORD`) for MVP. Use integration-light unit tests around pure utility functions and payload assembly.

**Tech Stack:** Node.js 20+, TypeScript, brocli, native `fetch`, Vitest, tsx

---

### Task 1: Initialize project scaffold and tooling

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.gitignore`
- Create: `README.md`
- Create: `src/index.ts`
- Create: `src/cli.ts`
- Create: `src/types.ts`

**Step 1: Write the failing test (project smoke execution)**

Create `tests/smoke/cli-entry.smoke.test.ts`:

```ts
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('project scaffold', () => {
  it('has CLI entry file', () => {
    expect(existsSync('src/index.ts')).toBe(true);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/smoke/cli-entry.smoke.test.ts`
Expected: FAIL because files/dependencies are missing.

**Step 3: Write minimal implementation**

Create `package.json`:

```json
{
  "name": "bb-cli",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "bin": {
    "bb": "dist/index.js"
  },
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "dev": "tsx src/index.ts",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "dependencies": {
    "@drizzle-team/brocli": "latest"
  },
  "devDependencies": {
    "@types/node": "^24.0.0",
    "tsx": "^4.0.0",
    "typescript": "^5.0.0",
    "vitest": "^3.0.0"
  },
  "engines": {
    "node": ">=20"
  }
}
```

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "declaration": true,
    "outDir": "dist",
    "rootDir": "src",
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src", "tests"]
}
```

Create `.gitignore`:

```gitignore
node_modules/
dist/
.env
coverage/
```

Create `src/index.ts`:

```ts
import { runCli } from './cli.js';

void runCli(process.argv.slice(2));
```

Create `src/cli.ts`:

```ts
export async function runCli(_argv: string[]): Promise<void> {
  console.log('bb CLI initialized');
}
```

Create `src/types.ts`:

```ts
export type PullRequestCreateInput = {
  title: string;
  description?: string;
  sourceBranch: string;
  destinationBranch: string;
};
```

Create `README.md` with setup and env-var notes.

**Step 4: Run test to verify it passes**

Run: `npm test -- tests/smoke/cli-entry.smoke.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add package.json tsconfig.json .gitignore README.md src/index.ts src/cli.ts src/types.ts tests/smoke/cli-entry.smoke.test.ts
git commit -m "chore: initialize bb cli typescript scaffold"
```

---

### Task 2: Add git context detection utilities

**Files:**
- Create: `src/git.ts`
- Create: `tests/unit/git.test.ts`

**Step 1: Write the failing test**

Create `tests/unit/git.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { parseBitbucketOriginUrl } from '../../src/git.js';

describe('parseBitbucketOriginUrl', () => {
  it('parses ssh origin', () => {
    expect(parseBitbucketOriginUrl('git@bitbucket.org:workspace/repo.git')).toEqual({
      workspace: 'workspace',
      repoSlug: 'repo'
    });
  });

  it('parses https origin', () => {
    expect(parseBitbucketOriginUrl('https://bitbucket.org/workspace/repo.git')).toEqual({
      workspace: 'workspace',
      repoSlug: 'repo'
    });
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/git.test.ts`
Expected: FAIL with missing module/function.

**Step 3: Write minimal implementation**

Create `src/git.ts`:

```ts
import { execSync } from 'node:child_process';

export function getCurrentBranch(): string {
  return execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim();
}

export function getOriginUrl(): string {
  return execSync('git remote get-url origin', { encoding: 'utf8' }).trim();
}

export function parseBitbucketOriginUrl(origin: string): { workspace: string; repoSlug: string } {
  const ssh = origin.match(/^git@bitbucket\.org:([^/]+)\/([^/.]+)(\.git)?$/);
  if (ssh) return { workspace: ssh[1], repoSlug: ssh[2] };

  const https = origin.match(/^https:\/\/bitbucket\.org\/([^/]+)\/([^/.]+)(\.git)?$/);
  if (https) return { workspace: https[1], repoSlug: https[2] };

  throw new Error(`Unsupported Bitbucket origin URL: ${origin}`);
}
```

**Step 4: Run test to verify it passes**

Run: `npm test -- tests/unit/git.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add src/git.ts tests/unit/git.test.ts
git commit -m "feat: add git context helpers for bitbucket repo detection"
```

---

### Task 3: Implement Bitbucket API client for PR creation

**Files:**
- Create: `src/bitbucket.ts`
- Create: `tests/unit/bitbucket.test.ts`
- Modify: `src/types.ts`

**Step 1: Write the failing test**

Create `tests/unit/bitbucket.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { buildCreatePullRequestPayload } from '../../src/bitbucket.js';

describe('buildCreatePullRequestPayload', () => {
  it('builds expected payload', () => {
    const payload = buildCreatePullRequestPayload({
      title: 'TECH-123 Fix totals',
      description: 'Fix edge-case rounding',
      sourceBranch: 'feature/tech-123',
      destinationBranch: 'main'
    });

    expect(payload).toEqual({
      title: 'TECH-123 Fix totals',
      description: 'Fix edge-case rounding',
      source: { branch: { name: 'feature/tech-123' } },
      destination: { branch: { name: 'main' } }
    });
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/bitbucket.test.ts`
Expected: FAIL because module/function doesn’t exist.

**Step 3: Write minimal implementation**

Update `src/types.ts` to include auth/config + response types.

Create `src/bitbucket.ts` with:

```ts
import type { PullRequestCreateInput } from './types.js';

export function buildCreatePullRequestPayload(input: PullRequestCreateInput) {
  return {
    title: input.title,
    description: input.description,
    source: { branch: { name: input.sourceBranch } },
    destination: { branch: { name: input.destinationBranch } }
  };
}

export async function createPullRequest(params: {
  workspace: string;
  repoSlug: string;
  username: string;
  appPassword: string;
  input: PullRequestCreateInput;
}): Promise<{ id: number; links?: { html?: { href?: string } } }> {
  const payload = buildCreatePullRequestPayload(params.input);
  const auth = Buffer.from(`${params.username}:${params.appPassword}`).toString('base64');

  const res = await fetch(
    `https://api.bitbucket.org/2.0/repositories/${params.workspace}/${params.repoSlug}/pullrequests`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    }
  );

  if (!res.ok) {
    throw new Error(`Bitbucket API error: ${res.status} ${await res.text()}`);
  }

  return (await res.json()) as { id: number; links?: { html?: { href?: string } } };
}
```

**Step 4: Run test to verify it passes**

Run: `npm test -- tests/unit/bitbucket.test.ts`
Expected: PASS.

**Step 5: Commit**

```bash
git add src/types.ts src/bitbucket.ts tests/unit/bitbucket.test.ts
git commit -m "feat: add bitbucket pull request api client"
```

---

### Task 4: Wire `bb pr create` command with brocli

**Files:**
- Modify: `src/cli.ts`
- Modify: `src/index.ts`
- Create: `src/env.ts`
- Create: `tests/unit/env.test.ts`

**Step 1: Write the failing test**

Create `tests/unit/env.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { getBitbucketCredentials } from '../../src/env.js';

describe('getBitbucketCredentials', () => {
  it('throws when env vars are missing', () => {
    expect(() => getBitbucketCredentials({} as NodeJS.ProcessEnv)).toThrow(
      'Missing BITBUCKET_USERNAME or BITBUCKET_APP_PASSWORD'
    );
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/unit/env.test.ts`
Expected: FAIL due to missing module.

**Step 3: Write minimal implementation**

Create `src/env.ts`:

```ts
export function getBitbucketCredentials(env: NodeJS.ProcessEnv): {
  username: string;
  appPassword: string;
} {
  const username = env.BITBUCKET_USERNAME;
  const appPassword = env.BITBUCKET_APP_PASSWORD;

  if (!username || !appPassword) {
    throw new Error('Missing BITBUCKET_USERNAME or BITBUCKET_APP_PASSWORD');
  }

  return { username, appPassword };
}
```

Modify `src/cli.ts` to define brocli command tree:
- `bb pr create --title <title> [--description <desc>] [--dest <branch>]`
- default destination branch: `main`
- source branch from `getCurrentBranch()`
- workspace/repo from `getOriginUrl()` + `parseBitbucketOriginUrl()`
- credentials from `getBitbucketCredentials(process.env)`
- call `createPullRequest(...)`
- print resulting URL.

Minimal shape (adapt final syntax to current brocli API docs):

```ts
import { run } from '@drizzle-team/brocli';
// ...imports...

export async function runCli(argv: string[]): Promise<void> {
  await run({
    name: 'bb',
    commands: {
      pr: {
        commands: {
          create: {
            options: {
              title: { type: 'string', required: true },
              description: { type: 'string', required: false },
              dest: { type: 'string', required: false }
            },
            handler: async (opts) => {
              // resolve context + call API
            }
          }
        }
      }
    }
  }, argv);
}
```

**Step 4: Run tests to verify pass**

Run: `npm test`
Expected: PASS for unit tests.

**Step 5: Commit**

```bash
git add src/cli.ts src/index.ts src/env.ts tests/unit/env.test.ts
git commit -m "feat: implement bb pr create command using brocli"
```

---

### Task 5: Validate full CLI workflow manually and document usage

**Files:**
- Modify: `README.md`
- Create: `.env.example`

**Step 1: Write the failing test (docs verification check)**

Create `tests/smoke/readme.smoke.test.ts`:

```ts
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('README usage', () => {
  it('mentions bb pr create command', () => {
    const readme = readFileSync('README.md', 'utf8');
    expect(readme).toContain('bb pr create --title');
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/smoke/readme.smoke.test.ts`
Expected: FAIL if usage is not documented.

**Step 3: Write minimal implementation**

Update `README.md` with:
- install/setup steps
- env vars (`BITBUCKET_USERNAME`, `BITBUCKET_APP_PASSWORD`)
- build/run commands
- example:

```bash
BITBUCKET_USERNAME=you BITBUCKET_APP_PASSWORD=xxxx npm run dev -- pr create --title "TECH-123: Fix invoice totals" --dest main
```

Create `.env.example`:

```env
BITBUCKET_USERNAME=your-username
BITBUCKET_APP_PASSWORD=your-app-password
```

Add manual verification steps:
1. Checkout feature branch
2. Ensure branch is pushed
3. Run CLI command
4. Verify PR URL opens correctly.

**Step 4: Run tests + manual command**

Run:
- `npm test`
- `npm run build`
- `npm run dev -- pr create --title "Test PR" --dest main` (in a real Bitbucket repo with env set)

Expected:
- Tests pass
- Build succeeds
- CLI prints PR URL.

**Step 5: Commit**

```bash
git add README.md .env.example tests/smoke/readme.smoke.test.ts
git commit -m "docs: add bb cli usage and environment setup"
```

---

### Task 6: Final quality pass

**Files:**
- Modify: `src/cli.ts` (if needed)
- Modify: `README.md` (if needed)

**Step 1: Run formatting/linting/test/build checks**

Run:
- `npm test`
- `npm run build`

Expected: All green.

**Step 2: Harden user-facing errors (minimal improvements)**

Ensure friendly messages for:
- unsupported remote URL
- missing env vars
- Bitbucket API non-2xx responses.

**Step 3: Re-run checks**

Run:
- `npm test`
- `npm run build`

Expected: PASS.

**Step 4: Commit final polish**

```bash
git add src/cli.ts README.md
git commit -m "chore: polish cli error handling and final checks"
```

**Step 5: Request review**

Use skill: `@requesting-code-review`

Run review request with summary of:
- command UX
- auth handling
- git origin parsing assumptions
- API error handling.
