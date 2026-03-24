import { password } from '@inquirer/prompts';
import type { BitbucketCredentials } from './types.js';

export async function promptBitbucketCredentials(): Promise<BitbucketCredentials> {
  const apiToken = await password({
    message: 'Bitbucket API token:'
  });

  if (!apiToken) {
    throw new Error('API token cannot be empty.');
  }

  return { apiToken };
}
