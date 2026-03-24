export function getBitbucketCredentialsFromEnv(env: NodeJS.ProcessEnv): {
  apiToken: string;
} | null {
  const apiToken = env.BITBUCKET_API_TOKEN;
  const legacyUsername = env.BITBUCKET_USERNAME;
  const legacyAppPassword = env.BITBUCKET_APP_PASSWORD;

  if (!apiToken && (legacyUsername || legacyAppPassword)) {
    throw new Error(
      'BITBUCKET_USERNAME / BITBUCKET_APP_PASSWORD are deprecated. Use BITBUCKET_API_TOKEN instead.'
    );
  }

  if (!apiToken) {
    return null;
  }

  return { apiToken };
}
