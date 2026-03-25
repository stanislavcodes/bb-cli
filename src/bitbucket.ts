import type {
  BitbucketCreatePullRequestResponse,
  BitbucketPullRequest,
  PullRequestCreateInput
} from './types.js';
import type { BitbucketCredentials } from './env.js';

type BitbucketUserResponse = {
  username?: string;
  nickname?: string;
  display_name?: string;
  account_id?: string;
};

function basicAuth(email: string, apiToken: string): string {
  return Buffer.from(`${email}:${apiToken}`).toString('base64');
}

function debugTokenUsage(context: string, email: string, apiToken: string): void {
  if (process.env.BB_DEBUG_AUTH !== '1') return;
  const tokenPrefix = apiToken.slice(0, 5);
  console.error(
    `[bb:auth-debug] ${context} email=${email} tokenPrefix=${tokenPrefix} tokenLength=${apiToken.length}`
  );
}

async function probeToken(email: string, apiToken: string): Promise<boolean> {
  debugTokenUsage('probeToken', email, apiToken);
  const auth = basicAuth(email, apiToken);
  const res = await fetch('https://api.bitbucket.org/2.0/repositories?pagelen=1', {
    method: 'GET',
    headers: {
      Authorization: `Basic ${auth}`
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
  email: string;
  apiToken: string;
  input: PullRequestCreateInput;
}): Promise<BitbucketCreatePullRequestResponse> {
  const payload = buildCreatePullRequestPayload(params.input);
  debugTokenUsage('createPullRequest', params.email, params.apiToken);
  const auth = basicAuth(params.email, params.apiToken);

  const res = await fetch(
    `https://api.bitbucket.org/2.0/repositories/${params.workspace}/${params.repoSlug}/pullrequests`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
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

export async function listOpenPullRequests(params: {
  workspace: string;
  repoSlug: string;
  email: string;
  apiToken: string;
}): Promise<BitbucketPullRequest[]> {
  debugTokenUsage('listOpenPullRequests', params.email, params.apiToken);
  const auth = basicAuth(params.email, params.apiToken);

  const query = new URLSearchParams({
    state: 'OPEN',
    pagelen: '50'
  });

  const res = await fetch(
    `https://api.bitbucket.org/2.0/repositories/${params.workspace}/${params.repoSlug}/pullrequests?${query.toString()}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Basic ${auth}`,
        Accept: 'application/json'
      }
    }
  );

  if (!res.ok) {
    throw new Error(`Bitbucket API error: ${res.status} ${await res.text()}`);
  }

  const data = (await res.json()) as { values?: BitbucketPullRequest[] };
  return data.values ?? [];
}

export async function getCurrentAuthenticatedUser(email: string, apiToken: string): Promise<string> {
  debugTokenUsage('getCurrentAuthenticatedUser', email, apiToken);
  const auth = basicAuth(email, apiToken);

  const res = await fetch('https://api.bitbucket.org/2.0/user', {
    method: 'GET',
    headers: {
      Authorization: `Basic ${auth}`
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
    const username = await getCurrentAuthenticatedUser(credentials.email, credentials.apiToken);
    return { username };
  } catch {
    const isTokenUsable = await probeToken(credentials.email, credentials.apiToken);
    if (isTokenUsable) {
      return {};
    }

    throw new Error(
      'Authentication failed (401). Ensure you use Atlassian email + Bitbucket API token (Basic auth), token was created for Bitbucket application, and required scopes include read:user:bitbucket plus repository/PR scopes.'
    );
  }
}
