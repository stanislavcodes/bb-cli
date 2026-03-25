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

  it('parses ssh alias origin when alias resolves to bitbucket.org', () => {
    expect(
      parseBitbucketOriginUrl(
        'git@bb-work:workspace/repo.git',
        (host) => (host === 'bb-work' ? 'bitbucket.org' : host)
      )
    ).toEqual({
      workspace: 'workspace',
      repoSlug: 'repo'
    });
  });

  it('parses ssh:// alias origin when alias resolves to bitbucket.org', () => {
    expect(
      parseBitbucketOriginUrl(
        'ssh://git@bb-personal/workspace/repo.git',
        (host) => (host === 'bb-personal' ? 'bitbucket.org' : host)
      )
    ).toEqual({
      workspace: 'workspace',
      repoSlug: 'repo'
    });
  });

  it('throws for non-bitbucket hosts', () => {
    expect(() =>
      parseBitbucketOriginUrl('git@github.com:workspace/repo.git', () => 'github.com')
    ).toThrow('Unsupported Bitbucket origin URL');
  });
});
