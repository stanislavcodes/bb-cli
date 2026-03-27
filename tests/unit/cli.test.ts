import { describe, expect, it } from 'vitest';
import {
  assertValidPrEditFlags,
  parseBitbucketPullRequestUrl,
  parsePrEditSelector,
  resolveSingleOpenPullRequestForBranch
} from '../../src/cli.js';

describe('parsePrEditSelector', () => {
  it('treats missing selector as current-branch', () => {
    expect(parsePrEditSelector()).toEqual({ kind: 'current-branch' });
  });

  it('treats numeric selector as pull request id', () => {
    expect(parsePrEditSelector('23')).toEqual({ kind: 'id', pullRequestId: 23 });
  });

  it('treats non-url non-number selector as branch', () => {
    expect(parsePrEditSelector('feature/tech-123')).toEqual({
      kind: 'branch',
      branch: 'feature/tech-123'
    });
  });
});

describe('parseBitbucketPullRequestUrl', () => {
  it('parses a Bitbucket pull request URL', () => {
    expect(
      parseBitbucketPullRequestUrl('https://bitbucket.org/acme/widgets/pull-requests/23')
    ).toEqual({ workspace: 'acme', repoSlug: 'widgets', pullRequestId: 23 });
  });
});

describe('assertValidPrEditFlags', () => {
  it('throws when no edit flags are provided', () => {
    expect(() => assertValidPrEditFlags({})).toThrow(
      'Nothing to edit. Provide at least one of --title, --body, --draft, or --ready.'
    );
  });

  it('throws when both draft flags are provided', () => {
    expect(() => assertValidPrEditFlags({ draft: true, ready: true })).toThrow(
      '--draft and --ready cannot be used together.'
    );
  });
});

describe('resolveSingleOpenPullRequestForBranch', () => {
  it('throws when multiple open PRs match the same source branch', () => {
    expect(() =>
      resolveSingleOpenPullRequestForBranch(
        [
          { id: 1, title: 'A', source: { branch: { name: 'feature/tech-123' } } },
          { id: 2, title: 'B', source: { branch: { name: 'feature/tech-123' } } }
        ],
        'feature/tech-123'
      )
    ).toThrow(
      'Multiple open pull requests found for branch feature/tech-123. Pass a pull request id instead.'
    );
  });
});
