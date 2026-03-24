export function getBitbucketCredentialsFromEnv(env: NodeJS.ProcessEnv): {
  username: string;
  appPassword: string;
} | null {
  const username = env.BITBUCKET_USERNAME;
  const appPassword = env.BITBUCKET_APP_PASSWORD;

  if (!username && !appPassword) {
    return null;
  }

  if (!username || !appPassword) {
    throw new Error('Both BITBUCKET_USERNAME and BITBUCKET_APP_PASSWORD must be set together.');
  }

  return { username, appPassword };
}

export function getBitbucketCredentials(env: NodeJS.ProcessEnv): {
  username: string;
  appPassword: string;
} {
  const credentials = getBitbucketCredentialsFromEnv(env);
  if (!credentials) {
    throw new Error('Missing BITBUCKET_USERNAME or BITBUCKET_APP_PASSWORD');
  }

  return credentials;
}
