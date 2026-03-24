export function getBitbucketCredentials(env: NodeJS.ProcessEnv): {
  username: string;
  appPassword: string;
} {
  const username = env.BITBUCKET_USERNAME;
  const appPassword = env.BITBUCKET_APP_PASSWORD;

  if (!username || !appPassword) {
    throw new Error('Missing BITBUCKET_USERNAME or BITBUCKET_APP_PASSWORD');
  }

  return { username, appPassword };
}
