import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CREDENTIALS_FILE,
  getAuthStatus,
  getBitbucketCredentialsFromFile,
  getCredentialsFilePath,
  resolveBitbucketCredentials
} from '../../src/env.js';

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
  it('loads credentials from the configured file', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bb-cli-env-test-'));
    const file = join(dir, 'credentials.env');

    try {
      writeFileSync(file, 'BITBUCKET_EMAIL=file@example.com\nBITBUCKET_API_TOKEN=file-token\n');

      const resolved = resolveBitbucketCredentials({
        BB_CREDENTIALS_FILE: file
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

  it('throws when no credentials file is available', () => {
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
