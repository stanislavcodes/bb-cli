import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('project scaffold', () => {
  it('has CLI entry file', () => {
    expect(existsSync('src/index.ts')).toBe(true);
  });
});
