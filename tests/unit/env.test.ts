import { describe, expect, it } from 'vitest';
import { getBitbucketCredentials, getBitbucketCredentialsFromEnv } from '../../src/env.js';

describe('getBitbucketCredentials', () => {
  it('throws when env vars are missing', () => {
    expect(() => getBitbucketCredentials({} as NodeJS.ProcessEnv)).toThrow(
      'Missing BITBUCKET_USERNAME or BITBUCKET_APP_PASSWORD'
    );
  });
});

describe('getBitbucketCredentialsFromEnv', () => {
  it('returns null when both vars are absent', () => {
    expect(getBitbucketCredentialsFromEnv({} as NodeJS.ProcessEnv)).toBeNull();
  });

  it('throws when only one variable is set', () => {
    expect(() =>
      getBitbucketCredentialsFromEnv({ BITBUCKET_USERNAME: 'alice' } as NodeJS.ProcessEnv)
    ).toThrow('Both BITBUCKET_USERNAME and BITBUCKET_APP_PASSWORD must be set together.');
  });

  it('returns credentials when both variables are set', () => {
    expect(
      getBitbucketCredentialsFromEnv({
        BITBUCKET_USERNAME: 'alice',
        BITBUCKET_APP_PASSWORD: 'secret'
      } as NodeJS.ProcessEnv)
    ).toEqual({ username: 'alice', appPassword: 'secret' });
  });
});
