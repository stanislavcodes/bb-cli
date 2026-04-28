import { describe, expect, it, vi } from 'vitest';
import {
  assertValidPrEditFlags,
  editPullRequest,
  formatPrDetails,
  parseBitbucketPullRequestUrl,
  parsePrEditSelector,
  resolvePrMergeOptions,
  resolveSingleOpenPullRequestForBranch
} from '../../src/cli.js';

describe('formatPrDetails', () => {
  it('includes the raw markdown description', () => {
    expect(
      formatPrDetails({
        id: 23,
        title: 'Add widgets',
        state: 'OPEN',
        description: '## Summary\n\n- Add **widgets**',
        source: { branch: { name: 'feature/widgets' } },
        destination: { branch: { name: 'main' } },
        author: { display_name: 'Ada Lovelace' },
        links: { html: { href: 'https://bitbucket.org/acme/widgets/pull-requests/23' } }
      })
    ).toEqual([
      '#23 Add widgets (feature/widgets -> main) https://bitbucket.org/acme/widgets/pull-requests/23',
      'State: OPEN',
      'Author: Ada Lovelace',
      'Description:',
      '## Summary\n\n- Add **widgets**'
    ]);
  });

  it('shows an empty marker when there is no description', () => {
    expect(formatPrDetails({ id: 23, title: 'Add widgets' })).toEqual([
      '#23 Add widgets (? -> ?)',
      'Description:',
      '(empty)'
    ]);
  });
});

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

describe('resolvePrMergeOptions', () => {
  it('defaults closeSourceBranch to true and leaves mergeStrategy unset', () => {
    expect(resolvePrMergeOptions({})).toEqual({
      closeSourceBranch: true,
      mergeStrategy: undefined
    });
  });

  it('preserves explicit merge options', () => {
    expect(
      resolvePrMergeOptions({
        closeSourceBranch: false,
        mergeStrategy: 'squash'
      })
    ).toEqual({
      closeSourceBranch: false,
      mergeStrategy: 'squash'
    });
  });
});

describe('resolveSingleOpenPullRequestForBranch', () => {
  it('throws when no open PR matches the source branch', () => {
    expect(() =>
      resolveSingleOpenPullRequestForBranch(
        [{ id: 1, title: 'A', source: { branch: { name: 'feature/other' } } }],
        'feature/tech-123'
      )
    ).toThrow('No open pull request found for branch feature/tech-123.');
  });

  it('returns the matching pull request when there is exactly one match', () => {
    expect(
      resolveSingleOpenPullRequestForBranch(
        [{ id: 1, title: 'A', source: { branch: { name: 'feature/tech-123' } } }],
        'feature/tech-123'
      )
    ).toEqual({ id: 1, title: 'A', source: { branch: { name: 'feature/tech-123' } } });
  });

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

describe('editPullRequest', () => {
  it('uses the current branch when selector is omitted', async () => {
    const updatePullRequest = vi.fn().mockResolvedValue({
      id: 23,
      title: 'Retitled',
      state: 'OPEN',
      links: { html: { href: 'https://bitbucket.org/acme/widgets/pull-requests/23' } }
    });

    await editPullRequest(
      {
        selector: undefined,
        title: 'Retitled',
        workspace: 'acme',
        repoSlug: 'widgets',
        email: 'dev@example.com',
        apiToken: 'token'
      },
      {
        getCurrentBranch: () => 'feature/tech-123',
        listOpenPullRequests: async () => [
          {
            id: 23,
            title: 'Old title',
            state: 'OPEN',
            source: { branch: { name: 'feature/tech-123' } }
          }
        ],
        getPullRequest: async () => {
          throw new Error('getPullRequest should not be called');
        },
        updatePullRequest
      }
    );

    expect(updatePullRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        pullRequestId: 23,
        input: { title: 'Retitled', description: undefined, draft: undefined }
      })
    );
  });

  it('maps --ready to draft: false', async () => {
    const updatePullRequest = vi.fn().mockResolvedValue({
      id: 23,
      title: 'Ready PR',
      state: 'OPEN'
    });

    await editPullRequest(
      {
        selector: '23',
        ready: true,
        workspace: 'acme',
        repoSlug: 'widgets',
        email: 'dev@example.com',
        apiToken: 'token'
      },
      {
        getCurrentBranch: () => 'feature/tech-123',
        listOpenPullRequests: async () => [],
        getPullRequest: async () => ({ id: 23, title: 'Ready PR', state: 'OPEN' }),
        updatePullRequest
      }
    );

    expect(updatePullRequest).toHaveBeenCalledWith(
      expect.objectContaining({ input: { title: undefined, description: undefined, draft: false } })
    );
  });

  it('rejects a pull request URL from another repository', async () => {
    await expect(
      editPullRequest(
        {
          selector: 'https://bitbucket.org/other/repo/pull-requests/23',
          title: 'Retitled',
          workspace: 'acme',
          repoSlug: 'widgets',
          email: 'dev@example.com',
          apiToken: 'token'
        },
        {
          getCurrentBranch: () => 'feature/tech-123',
          listOpenPullRequests: async () => [],
          getPullRequest: async () => ({ id: 23, title: 'Old title', state: 'OPEN' }),
          updatePullRequest: vi.fn()
        }
      )
    ).rejects.toThrow('Pull request URL must belong to the current repository.');
  });

  it('rejects non-open pull requests before update', async () => {
    await expect(
      editPullRequest(
        {
          selector: '23',
          title: 'Retitled',
          workspace: 'acme',
          repoSlug: 'widgets',
          email: 'dev@example.com',
          apiToken: 'token'
        },
        {
          getCurrentBranch: () => 'feature/tech-123',
          listOpenPullRequests: async () => [],
          getPullRequest: async () => ({ id: 23, title: 'Old title', state: 'DECLINED' }),
          updatePullRequest: vi.fn()
        }
      )
    ).rejects.toThrow('Only open pull requests can be edited.');
  });
});
