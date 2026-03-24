import { describe, expect, it } from 'vitest';
import { getBitbucketCredentialsFromEnv } from '../../src/env.js';

describe('getBitbucketCredentialsFromEnv', () => {
  it('returns null when token var is absent', () => {
    expect(getBitbucketCredentialsFromEnv({} as NodeJS.ProcessEnv)).toBeNull();
  });

  it('returns token when BITBUCKET_API_TOKEN is set', () => {
    expect(
      getBitbucketCredentialsFromEnv({
        BITBUCKET_API_TOKEN: 'token-123'
      } as NodeJS.ProcessEnv)
    ).toEqual({ apiToken: 'token-123' });
  });

  it('throws for deprecated app-password env vars', () => {
    expect(() =>
      getBitbucketCredentialsFromEnv({
        BITBUCKET_USERNAME: 'alice',
        BITBUCKET_APP_PASSWORD: 'secret'
      } as NodeJS.ProcessEnv)
    ).toThrow('deprecated');
  });
});
