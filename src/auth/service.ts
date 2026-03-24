import { validateBitbucketCredentials } from '../bitbucket.js';
import { getBitbucketCredentialsFromEnv } from '../env.js';
import { promptBitbucketCredentials } from './prompt.js';
import type { BitbucketCredentials, CredentialsSource } from './types.js';

async function defaultLoadStoredCredentials(): Promise<BitbucketCredentials | null> {
  const { loadStoredCredentials } = await import('./store.js');
  return loadStoredCredentials();
}

async function defaultSaveStoredCredentials(credentials: BitbucketCredentials): Promise<void> {
  const { saveStoredCredentials } = await import('./store.js');
  return saveStoredCredentials(credentials);
}

async function defaultClearStoredCredentials(): Promise<boolean> {
  const { clearStoredCredentials } = await import('./store.js');
  return clearStoredCredentials();
}

export async function resolveBitbucketCredentials(
  env: NodeJS.ProcessEnv,
  load: () => Promise<BitbucketCredentials | null> = defaultLoadStoredCredentials
): Promise<BitbucketCredentials & { source: CredentialsSource }> {
  const envCredentials = getBitbucketCredentialsFromEnv(env);
  if (envCredentials) {
    return { ...envCredentials, source: 'env' };
  }

  const stored = await load();
  if (stored) {
    return { ...stored, source: 'keyring' };
  }

  throw new Error(
    'No credentials found. Run `bb auth login` or set BITBUCKET_USERNAME and BITBUCKET_APP_PASSWORD.'
  );
}

export async function loginBitbucketInteractive(deps?: {
  prompt?: () => Promise<BitbucketCredentials>;
  validate?: (credentials: BitbucketCredentials) => Promise<void>;
  save?: (credentials: BitbucketCredentials) => Promise<void>;
}): Promise<{ username: string }> {
  const prompt = deps?.prompt ?? promptBitbucketCredentials;
  const validate = deps?.validate ?? validateBitbucketCredentials;
  const save = deps?.save ?? defaultSaveStoredCredentials;

  const credentials = await prompt();
  await validate(credentials);
  await save(credentials);

  return { username: credentials.username };
}

export async function getAuthStatus(
  env: NodeJS.ProcessEnv,
  load: () => Promise<BitbucketCredentials | null> = defaultLoadStoredCredentials
): Promise<{ loggedIn: boolean; username?: string; source?: CredentialsSource }> {
  const envCredentials = getBitbucketCredentialsFromEnv(env);
  if (envCredentials) {
    return { loggedIn: true, username: envCredentials.username, source: 'env' };
  }

  const stored = await load();
  if (stored) {
    return { loggedIn: true, username: stored.username, source: 'keyring' };
  }

  return { loggedIn: false };
}

export async function logoutBitbucket(
  clear: () => Promise<boolean> = defaultClearStoredCredentials
): Promise<boolean> {
  return clear();
}
