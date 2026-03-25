import { existsSync, readFileSync } from 'node:fs';

export const DEFAULT_CREDENTIALS_FILE = '/etc/bb-cli/credentials.env';

export type BitbucketCredentials = {
  email: string;
  apiToken: string;
};

export type BitbucketCredentialsSource = 'file' | 'env';

export type ResolvedBitbucketCredentials = BitbucketCredentials & {
  source: BitbucketCredentialsSource;
  filePath?: string;
};

export type AuthStatus = {
  loggedIn: boolean;
  source?: BitbucketCredentialsSource;
  email?: string;
  filePath?: string;
};

function parseEnvLikeFile(content: string): Record<string, string> {
  const result: Record<string, string> = {};

  for (const rawLine of content.split(/\r?\n/)) {
    let line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    if (line.startsWith('export ')) {
      line = line.slice('export '.length).trim();
    }

    const separatorIndex = line.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    let value = line.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    result[key] = value;
  }

  return result;
}

function extractCredentials(
  vars: Record<string, string | undefined>,
  sourceLabel: string
): BitbucketCredentials | null {
  const email = vars.BITBUCKET_EMAIL;
  const apiToken = vars.BITBUCKET_API_TOKEN;

  if (!email && !apiToken) {
    return null;
  }

  if (!email || !apiToken) {
    throw new Error(
      `Both BITBUCKET_EMAIL and BITBUCKET_API_TOKEN must be set together (${sourceLabel}).`
    );
  }

  return { email, apiToken };
}

export function getCredentialsFilePath(env: NodeJS.ProcessEnv): string {
  return env.BB_CREDENTIALS_FILE?.trim() || DEFAULT_CREDENTIALS_FILE;
}

export function getBitbucketCredentialsFromEnv(env: NodeJS.ProcessEnv): BitbucketCredentials | null {
  return extractCredentials(
    {
      BITBUCKET_EMAIL: env.BITBUCKET_EMAIL,
      BITBUCKET_API_TOKEN: env.BITBUCKET_API_TOKEN
    },
    'environment variables'
  );
}

export function getBitbucketCredentialsFromFile(path: string): BitbucketCredentials | null {
  if (!existsSync(path)) {
    return null;
  }

  let content: string;
  try {
    content = readFileSync(path, 'utf8');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown file read error';
    throw new Error(`Failed to read credentials file at ${path}: ${message}`);
  }

  const parsed = parseEnvLikeFile(content);
  return extractCredentials(parsed, `credentials file ${path}`);
}

export function resolveBitbucketCredentials(env: NodeJS.ProcessEnv): ResolvedBitbucketCredentials {
  const filePath = getCredentialsFilePath(env);
  const fileCredentials = getBitbucketCredentialsFromFile(filePath);
  if (fileCredentials) {
    return { ...fileCredentials, source: 'file', filePath };
  }

  const envCredentials = getBitbucketCredentialsFromEnv(env);
  if (envCredentials) {
    return { ...envCredentials, source: 'env' };
  }

  throw new Error(
    `No credentials found. Create ${filePath} with BITBUCKET_EMAIL and BITBUCKET_API_TOKEN, or export both variables in your shell.`
  );
}

export function getAuthStatus(env: NodeJS.ProcessEnv): AuthStatus {
  try {
    const resolved = resolveBitbucketCredentials(env);
    return {
      loggedIn: true,
      source: resolved.source,
      email: resolved.email,
      filePath: resolved.filePath
    };
  } catch {
    return { loggedIn: false };
  }
}
