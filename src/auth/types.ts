export type BitbucketCredentials = {
  username: string;
  appPassword: string;
};

export type CredentialsSource = 'env' | 'keyring';
