import { describe, expect, it } from 'vitest';
import { parseBitbucketOriginUrl } from '../../src/git.js';

describe('parseBitbucketOriginUrl', () => {
  it('parses ssh origin', () => {
    expect(parseBitbucketOriginUrl('git@bitbucket.org:workspace/repo.git')).toEqual({
      workspace: 'workspace',
      repoSlug: 'repo'
    });
  });

  it('parses https origin', () => {
    expect(parseBitbucketOriginUrl('https://bitbucket.org/workspace/repo.git')).toEqual({
      workspace: 'workspace',
      repoSlug: 'repo'
    });
  });
});
