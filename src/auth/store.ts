import keytar from 'keytar';
import type { BitbucketCredentials } from './types.js';

const SERVICE = 'bb-cli.bitbucket';
const ACCOUNT = 'default';

type StoredCredentials = {
  username: string;
  appPassword: string;
};

function wrapStorageError(error: unknown): Error {
  const message = error instanceof Error ? error.message : 'Unknown secure storage error';
  return new Error(
    `Secure storage unavailable. Ensure your Linux keyring service is running (libsecret/Secret Service). Details: ${message}`
  );
}

export async function saveStoredCredentials(credentials: BitbucketCredentials): Promise<void> {
  try {
    const payload: StoredCredentials = {
      username: credentials.username,
      appPassword: credentials.appPassword
    };

    await keytar.setPassword(SERVICE, ACCOUNT, JSON.stringify(payload));
  } catch (error) {
    throw wrapStorageError(error);
  }
}

export async function loadStoredCredentials(): Promise<BitbucketCredentials | null> {
  try {
    const value = await keytar.getPassword(SERVICE, ACCOUNT);
    if (!value) {
      return null;
    }

    const parsed = JSON.parse(value) as Partial<StoredCredentials>;
    if (!parsed.username || !parsed.appPassword) {
      throw new Error('Stored credentials are invalid. Run `bb auth logout` then `bb auth login`.');
    }

    return {
      username: parsed.username,
      appPassword: parsed.appPassword
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('Stored credentials are invalid')) {
      throw error;
    }

    throw wrapStorageError(error);
  }
}

export async function clearStoredCredentials(): Promise<boolean> {
  try {
    return await keytar.deletePassword(SERVICE, ACCOUNT);
  } catch (error) {
    throw wrapStorageError(error);
  }
}
