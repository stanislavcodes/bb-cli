import { input, password } from '@inquirer/prompts';
import type { BitbucketCredentials } from './types.js';

export async function promptBitbucketCredentials(): Promise<BitbucketCredentials> {
  const username = (await input({
    message: 'Bitbucket username:'
  })).trim();

  if (!username) {
    throw new Error('Username cannot be empty.');
  }

  const appPassword = await password({
    message: 'Bitbucket app password:'
  });

  if (!appPassword) {
    throw new Error('App password cannot be empty.');
  }

  return { username, appPassword };
}
