import { describe, expect, it } from 'vitest';
import {
  buildCreatePullRequestPayload,
  buildMergePullRequestPayload,
  buildUpdatePullRequestPayload
} from '../../src/bitbucket.js';

describe('buildCreatePullRequestPayload', () => {
  it('builds expected payload', () => {
    const payload = buildCreatePullRequestPayload({
      title: 'TECH-123 Fix totals',
      description: 'Fix edge-case rounding',
      sourceBranch: 'feature/tech-123',
      destinationBranch: 'main'
    });

    expect(payload).toEqual({
      title: 'TECH-123 Fix totals',
      description: 'Fix edge-case rounding',
      source: { branch: { name: 'feature/tech-123' } },
      destination: { branch: { name: 'main' } }
    });
  });
});

describe('buildUpdatePullRequestPayload', () => {
  it('omits undefined fields but keeps empty strings and draft booleans', () => {
    expect(
      buildUpdatePullRequestPayload({
        title: 'Retitle PR',
        description: '',
        draft: false
      })
    ).toEqual({
      title: 'Retitle PR',
      description: '',
      draft: false
    });
  });

  it('supports draft-only updates', () => {
    expect(buildUpdatePullRequestPayload({ draft: true })).toEqual({ draft: true });
  });
});

describe('buildMergePullRequestPayload', () => {
  it('maps merge options to Bitbucket merge payload fields', () => {
    expect(
      buildMergePullRequestPayload({
        closeSourceBranch: true,
        mergeStrategy: 'squash'
      })
    ).toEqual({
      close_source_branch: true,
      merge_strategy: 'squash'
    });
  });

  it('omits undefined merge fields', () => {
    expect(buildMergePullRequestPayload({ closeSourceBranch: true })).toEqual({
      close_source_branch: true
    });
  });
});
