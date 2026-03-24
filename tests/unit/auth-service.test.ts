import { describe, expect, it, vi } from 'vitest';
import {
  getAuthStatus,
  loginBitbucketInteractive,
  logoutBitbucket,
  resolveBitbucketCredentials
} from '../../src/auth/service.js';

describe('resolveBitbucketCredentials', () => {
  it('prefers environment token when available', async () => {
    const load = vi.fn().mockResolvedValue({ apiToken: 'stored-token', username: 'stored-user' });

    const result = await resolveBitbucketCredentials(
      {
        BITBUCKET_API_TOKEN: 'env-token'
      } as NodeJS.ProcessEnv,
      load
    );

    expect(result).toEqual({ apiToken: 'env-token', source: 'env' });
    expect(load).not.toHaveBeenCalled();
  });

  it('falls back to keyring when env var is not set', async () => {
    const result = await resolveBitbucketCredentials(
      {} as NodeJS.ProcessEnv,
      async () => ({ apiToken: 'stored-token', username: 'stored-user' })
    );

    expect(result).toEqual({ apiToken: 'stored-token', username: 'stored-user', source: 'keyring' });
  });

  it('throws when no credentials exist', async () => {
    await expect(
      resolveBitbucketCredentials({} as NodeJS.ProcessEnv, async () => null)
    ).rejects.toThrow('No credentials found. Run `bb auth login` or set BITBUCKET_API_TOKEN.');
  });
});

describe('loginBitbucketInteractive', () => {
  it('validates token and saves with resolved username', async () => {
    const prompt = vi.fn().mockResolvedValue({ apiToken: 'token-123' });
    const validate = vi.fn().mockResolvedValue({ username: 'alice' });
    const save = vi.fn().mockResolvedValue(undefined);

    const result = await loginBitbucketInteractive({ prompt, validate, save });

    expect(validate).toHaveBeenCalledWith({ apiToken: 'token-123' });
    expect(save).toHaveBeenCalledWith({ apiToken: 'token-123', username: 'alice' });
    expect(result).toEqual({ username: 'alice' });
  });
});

describe('getAuthStatus', () => {
  it('reports env source when token env var is present', async () => {
    const status = await getAuthStatus({
      BITBUCKET_API_TOKEN: 'env-token'
    } as NodeJS.ProcessEnv);

    expect(status.loggedIn).toBe(true);
    expect(status.source).toBe('env');
  });

  it('reports keyring source when stored credentials exist', async () => {
    const status = await getAuthStatus(
      {} as NodeJS.ProcessEnv,
      async () => ({ apiToken: 'stored-token', username: 'stored-user' })
    );

    expect(status).toEqual({ loggedIn: true, username: 'stored-user', source: 'keyring' });
  });

  it('reports logged out when no credentials exist', async () => {
    const status = await getAuthStatus({} as NodeJS.ProcessEnv, async () => null);
    expect(status).toEqual({ loggedIn: false });
  });
});

describe('logoutBitbucket', () => {
  it('returns clear result', async () => {
    const clear = vi.fn().mockResolvedValue(true);
    await expect(logoutBitbucket(clear)).resolves.toBe(true);
  });
});
