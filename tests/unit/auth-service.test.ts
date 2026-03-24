import { describe, expect, it, vi } from 'vitest';
import {
  getAuthStatus,
  loginBitbucketInteractive,
  logoutBitbucket,
  resolveBitbucketCredentials
} from '../../src/auth/service.js';

describe('resolveBitbucketCredentials', () => {
  it('prefers environment credentials when available', async () => {
    const load = vi.fn().mockResolvedValue({ username: 'stored', appPassword: 'stored-pass' });

    const result = await resolveBitbucketCredentials(
      {
        BITBUCKET_USERNAME: 'env-user',
        BITBUCKET_APP_PASSWORD: 'env-pass'
      } as NodeJS.ProcessEnv,
      load
    );

    expect(result).toEqual({ username: 'env-user', appPassword: 'env-pass', source: 'env' });
    expect(load).not.toHaveBeenCalled();
  });

  it('falls back to keyring when env vars are not set', async () => {
    const result = await resolveBitbucketCredentials(
      {} as NodeJS.ProcessEnv,
      async () => ({ username: 'stored', appPassword: 'stored-pass' })
    );

    expect(result).toEqual({ username: 'stored', appPassword: 'stored-pass', source: 'keyring' });
  });

  it('throws when no credentials exist', async () => {
    await expect(
      resolveBitbucketCredentials({} as NodeJS.ProcessEnv, async () => null)
    ).rejects.toThrow('No credentials found. Run `bb auth login`');
  });
});

describe('loginBitbucketInteractive', () => {
  it('validates and saves prompted credentials', async () => {
    const prompt = vi.fn().mockResolvedValue({ username: 'alice', appPassword: 'secret' });
    const validate = vi.fn().mockResolvedValue(undefined);
    const save = vi.fn().mockResolvedValue(undefined);

    const result = await loginBitbucketInteractive({ prompt, validate, save });

    expect(validate).toHaveBeenCalledWith({ username: 'alice', appPassword: 'secret' });
    expect(save).toHaveBeenCalledWith({ username: 'alice', appPassword: 'secret' });
    expect(result).toEqual({ username: 'alice' });
  });
});

describe('getAuthStatus', () => {
  it('reports env source when env vars are present', async () => {
    const status = await getAuthStatus({
      BITBUCKET_USERNAME: 'env-user',
      BITBUCKET_APP_PASSWORD: 'env-pass'
    } as NodeJS.ProcessEnv);

    expect(status).toEqual({ loggedIn: true, username: 'env-user', source: 'env' });
  });

  it('reports keyring source when stored credentials exist', async () => {
    const status = await getAuthStatus(
      {} as NodeJS.ProcessEnv,
      async () => ({ username: 'stored', appPassword: 'secret' })
    );

    expect(status).toEqual({ loggedIn: true, username: 'stored', source: 'keyring' });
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
