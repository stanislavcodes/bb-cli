import { describe, expect, it } from 'vitest';
import { buildCreatePullRequestPayload } from '../../src/bitbucket.js';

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
