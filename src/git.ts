import { execSync } from 'node:child_process';

export function getCurrentBranch(): string {
  return execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim();
}

export function getOriginUrl(): string {
  return execSync('git remote get-url origin', { encoding: 'utf8' }).trim();
}

export function parseBitbucketOriginUrl(origin: string): { workspace: string; repoSlug: string } {
  const ssh = origin.match(/^git@bitbucket\.org:([^/]+)\/([^/.]+?)(?:\.git)?$/);
  if (ssh) return { workspace: ssh[1], repoSlug: ssh[2] };

  const https = origin.match(/^https:\/\/bitbucket\.org\/([^/]+)\/([^/.]+?)(?:\.git)?$/);
  if (https) return { workspace: https[1], repoSlug: https[2] };

  throw new Error(`Unsupported Bitbucket origin URL: ${origin}`);
}
