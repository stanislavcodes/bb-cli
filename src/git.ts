import { execFileSync, execSync } from 'node:child_process';

export function getCurrentBranch(): string {
  return execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim();
}

export function getOriginUrl(): string {
  return execSync('git remote get-url origin', { encoding: 'utf8' }).trim();
}

function parseWorkspaceAndRepo(path: string): { workspace: string; repoSlug: string } {
  const normalized = path.replace(/^\/+/, '');
  const parts = normalized.split('/');

  if (parts.length < 2 || !parts[0] || !parts[1]) {
    throw new Error(`Unsupported Bitbucket origin URL path: ${path}`);
  }

  const workspace = parts[0];
  const repoSlug = parts[1].replace(/\.git$/, '');

  if (!repoSlug) {
    throw new Error(`Unsupported Bitbucket origin URL path: ${path}`);
  }

  return { workspace, repoSlug };
}

export function resolveSshHostAlias(host: string): string {
  try {
    const output = execFileSync('ssh', ['-G', host], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    });

    for (const rawLine of output.split(/\r?\n/)) {
      const line = rawLine.trim();
      const match = line.match(/^hostname\s+(.+)$/i);
      if (match) {
        return match[1].trim().toLowerCase();
      }
    }
  } catch {
    // Ignore SSH config lookup failures and fall back to raw host.
  }

  return host.toLowerCase();
}

export function parseBitbucketOriginUrl(
  origin: string,
  resolveHost: (host: string) => string = resolveSshHostAlias
): { workspace: string; repoSlug: string } {
  const trimmed = origin.trim();

  if (trimmed.startsWith('https://')) {
    const url = new URL(trimmed);
    if (url.hostname.toLowerCase() !== 'bitbucket.org') {
      throw new Error(`Unsupported Bitbucket origin URL: ${origin}`);
    }

    return parseWorkspaceAndRepo(url.pathname);
  }

  const sshScp = trimmed.match(/^git@([^:]+):(.+)$/);
  if (sshScp) {
    const resolvedHost = resolveHost(sshScp[1]);
    if (resolvedHost !== 'bitbucket.org') {
      throw new Error(`Unsupported Bitbucket origin URL: ${origin}`);
    }

    return parseWorkspaceAndRepo(sshScp[2]);
  }

  if (trimmed.startsWith('ssh://')) {
    const url = new URL(trimmed);
    const resolvedHost = resolveHost(url.hostname);
    if (resolvedHost !== 'bitbucket.org') {
      throw new Error(`Unsupported Bitbucket origin URL: ${origin}`);
    }

    return parseWorkspaceAndRepo(url.pathname);
  }

  throw new Error(`Unsupported Bitbucket origin URL: ${origin}`);
}
