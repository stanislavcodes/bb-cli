import type {
  BitbucketCreatePullRequestResponse,
  PullRequestCreateInput
} from './types.js';
import type { BitbucketCredentials } from './auth/types.js';

type BitbucketUserResponse = {
  username?: string;
  nickname?: string;
  display_name?: string;
  account_id?: string;
};

async function probeToken(apiToken: string): Promise<boolean> {
  const res = await fetch('https://api.bitbucket.org/2.0/repositories?pagelen=1', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${apiToken}`
    }
  });

  return res.ok;
}

export function buildCreatePullRequestPayload(input: PullRequestCreateInput) {
  return {
    title: input.title,
    description: input.description,
    source: { branch: { name: input.sourceBranch } },
    destination: { branch: { name: input.destinationBranch } }
  };
}

export async function createPullRequest(params: {
  workspace: string;
  repoSlug: string;
  apiToken: string;
  input: PullRequestCreateInput;
}): Promise<BitbucketCreatePullRequestResponse> {
  const payload = buildCreatePullRequestPayload(params.input);

  const res = await fetch(
    `https://api.bitbucket.org/2.0/repositories/${params.workspace}/${params.repoSlug}/pullrequests`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.apiToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    }
  );

  if (!res.ok) {
    throw new Error(`Bitbucket API error: ${res.status} ${await res.text()}`);
  }

  return (await res.json()) as BitbucketCreatePullRequestResponse;
}

export async function getCurrentAuthenticatedUser(apiToken: string): Promise<string> {
  const res = await fetch('https://api.bitbucket.org/2.0/user', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${apiToken}`
    }
  });

  if (!res.ok) {
    throw new Error(`Authentication failed (${res.status}). Check your Bitbucket API token scopes.`);
  }

  const user = (await res.json()) as BitbucketUserResponse;

  return user.username ?? user.nickname ?? user.display_name ?? user.account_id ?? 'unknown-user';
}

export async function validateBitbucketCredentials(
  credentials: BitbucketCredentials
): Promise<{ username?: string }> {
  try {
    const username = await getCurrentAuthenticatedUser(credentials.apiToken);
    return { username };
  } catch {
    const isTokenUsable = await probeToken(credentials.apiToken);
    if (isTokenUsable) {
      return {};
    }

    throw new Error(
      'Authentication failed (401). Your token is invalid/expired, or missing required Bitbucket scopes.'
    );
  }
}
