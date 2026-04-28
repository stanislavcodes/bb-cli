import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CREDENTIALS_FILE,
  getAuthStatus,
  getBitbucketCredentialsFromEnv,
  getBitbucketCredentialsFromFile,
  getCredentialsFilePath,
  resolveBitbucketCredentials
} from '../../src/env.js';

describe('getBitbucketCredentialsFromEnv', () => {
  it('returns null when vars are absent', () => {
    expect(getBitbucketCredentialsFromEnv({} as NodeJS.ProcessEnv)).toBeNull();
  });

  it('returns credentials when both vars are set', () => {
    expect(
      getBitbucketCredentialsFromEnv({
        BITBUCKET_EMAIL: 'alice@example.com',
        BITBUCKET_API_TOKEN: 'token-123'
      } as NodeJS.ProcessEnv)
    ).toEqual({ email: 'alice@example.com', apiToken: 'token-123' });
  });

  it('throws when only one variable is set', () => {
    expect(() =>
      getBitbucketCredentialsFromEnv({
        BITBUCKET_EMAIL: 'alice@example.com'
      } as NodeJS.ProcessEnv)
    ).toThrow(
      'Both BITBUCKET_EMAIL and BITBUCKET_API_TOKEN must be set together (environment variables).'
    );
  });
});

describe('getCredentialsFilePath', () => {
  it('uses default path when override is not set', () => {
    expect(getCredentialsFilePath({} as NodeJS.ProcessEnv)).toBe(DEFAULT_CREDENTIALS_FILE);
  });

  it('uses BB_CREDENTIALS_FILE when set', () => {
    expect(
      getCredentialsFilePath({ BB_CREDENTIALS_FILE: '/custom/path/creds.env' } as NodeJS.ProcessEnv)
    ).toBe('/custom/path/creds.env');
  });
});

describe('getBitbucketCredentialsFromFile', () => {
  it('returns null when file does not exist', () => {
    expect(getBitbucketCredentialsFromFile('/tmp/not-existing-credentials-file.env')).toBeNull();
  });

  it('parses env-style credentials file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bb-cli-env-test-'));
    const file = join(dir, 'credentials.env');

    try {
      writeFileSync(
        file,
        [
          '# comment',
          'export BITBUCKET_EMAIL="alice@example.com"',
          "BITBUCKET_API_TOKEN='token-xyz'"
        ].join('\n')
      );

      expect(getBitbucketCredentialsFromFile(file)).toEqual({
        email: 'alice@example.com',
        apiToken: 'token-xyz'
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('throws when file has partial credentials', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bb-cli-env-test-'));
    const file = join(dir, 'credentials.env');

    try {
      writeFileSync(file, 'BITBUCKET_EMAIL=alice@example.com\n');

      expect(() => getBitbucketCredentialsFromFile(file)).toThrow(
        `Both BITBUCKET_EMAIL and BITBUCKET_API_TOKEN must be set together (credentials file ${file}).`
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('resolveBitbucketCredentials', () => {
  it('prefers file credentials over process env credentials', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bb-cli-env-test-'));
    const file = join(dir, 'credentials.env');

    try {
      writeFileSync(file, 'BITBUCKET_EMAIL=file@example.com\nBITBUCKET_API_TOKEN=file-token\n');

      const resolved = resolveBitbucketCredentials({
        BB_CREDENTIALS_FILE: file,
        BITBUCKET_EMAIL: 'env@example.com',
        BITBUCKET_API_TOKEN: 'env-token'
      } as NodeJS.ProcessEnv);

      expect(resolved).toEqual({
        email: 'file@example.com',
        apiToken: 'file-token',
        source: 'file',
        filePath: file
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('falls back to process env when file is missing', () => {
    const resolved = resolveBitbucketCredentials({
      BB_CREDENTIALS_FILE: '/tmp/not-existing-credentials-file.env',
      BITBUCKET_EMAIL: 'env@example.com',
      BITBUCKET_API_TOKEN: 'env-token'
    } as NodeJS.ProcessEnv);

    expect(resolved).toEqual({
      email: 'env@example.com',
      apiToken: 'env-token',
      source: 'env'
    });
  });

  it('throws when no credentials are available', () => {
    expect(() =>
      resolveBitbucketCredentials({
        BB_CREDENTIALS_FILE: '/tmp/not-existing-credentials-file.env'
      } as NodeJS.ProcessEnv)
    ).toThrow('No credentials found.');
  });
});

describe('getAuthStatus', () => {
  it('reports file-backed status', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bb-cli-env-test-'));
    const file = join(dir, 'credentials.env');

    try {
      writeFileSync(file, 'BITBUCKET_EMAIL=file@example.com\nBITBUCKET_API_TOKEN=file-token\n');

      const status = getAuthStatus({ BB_CREDENTIALS_FILE: file } as NodeJS.ProcessEnv);

      expect(status).toEqual({
        loggedIn: true,
        source: 'file',
        email: 'file@example.com',
        filePath: file
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('reports not logged in when no credentials are available', () => {
    const status = getAuthStatus({ BB_CREDENTIALS_FILE: '/tmp/not-existing-credentials-file.env' } as NodeJS.ProcessEnv);
    expect(status).toEqual({ loggedIn: false });
  });
});
