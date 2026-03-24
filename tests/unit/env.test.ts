import { describe, expect, it } from 'vitest';
import { getBitbucketCredentials } from '../../src/env.js';

describe('getBitbucketCredentials', () => {
  it('throws when env vars are missing', () => {
    expect(() => getBitbucketCredentials({} as NodeJS.ProcessEnv)).toThrow(
      'Missing BITBUCKET_USERNAME or BITBUCKET_APP_PASSWORD'
    );
  });
});
