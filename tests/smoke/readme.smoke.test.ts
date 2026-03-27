import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('README usage', () => {
  it('mentions bb pr create command', () => {
    const readme = readFileSync('README.md', 'utf8');
    expect(readme).toContain('bb pr create --title');
  });

  it('mentions bb pr edit command', () => {
    const readme = readFileSync('README.md', 'utf8');
    expect(readme).toContain('bb pr edit');
    expect(readme).toContain('--draft');
    expect(readme).toContain('--ready');
  });
});
