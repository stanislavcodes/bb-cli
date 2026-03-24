export type BitbucketCredentials = {
  apiToken: string;
  username?: string;
};

export type CredentialsSource = 'env' | 'keyring';
