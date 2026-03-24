import keytar from 'keytar';
import type { BitbucketCredentials } from './types.js';

const SERVICE = 'bb-cli.bitbucket';
const ACCOUNT = 'default';

type StoredCredentials = {
  apiToken: string;
  username?: string;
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
      apiToken: credentials.apiToken,
      username: credentials.username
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

    const parsed = JSON.parse(value) as Partial<StoredCredentials> & {
      appPassword?: string;
    };

    if (parsed.apiToken) {
      return {
        apiToken: parsed.apiToken,
        username: parsed.username
      };
    }

    if (parsed.appPassword) {
      throw new Error(
        'Stored credentials use deprecated app passwords. Run `bb auth logout` and `bb auth login` with an API token.'
      );
    }

    throw new Error('Stored credentials are invalid. Run `bb auth logout` then `bb auth login`.');
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('Stored credentials are invalid') ||
        error.message.includes('deprecated app passwords'))
    ) {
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
