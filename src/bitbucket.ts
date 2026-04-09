import type {
  BitbucketCommitStatus,
  BitbucketCreatePullRequestResponse,
  BitbucketPullRequest,
  BitbucketPullRequestActivityEntry,
  PullRequestCreateInput,
  PullRequestMergeInput,
  PullRequestUpdateInput
} from './types.js';
import type { BitbucketCredentials } from './env.js';

type BitbucketUserResponse = {
  uuid?: string;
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

async function bitbucketGet<T>(params: {
  path: string;
  email: string;
  apiToken: string;
}): Promise<T> {
  debugTokenUsage(`GET ${params.path}`, params.email, params.apiToken);
  const auth = basicAuth(params.email, params.apiToken);

  const res = await fetch(`https://api.bitbucket.org/2.0${params.path}`, {
    method: 'GET',
    headers: {
      Authorization: `Basic ${auth}`,
      Accept: 'application/json'
    }
  });

  if (!res.ok) {
    throw new Error(`Bitbucket API error: ${res.status} ${await res.text()}`);
  }

  return (await res.json()) as T;
}

async function bitbucketPost<T>(params: {
  path: string;
  email: string;
  apiToken: string;
  body?: unknown;
}): Promise<T> {
  debugTokenUsage(`POST ${params.path}`, params.email, params.apiToken);
  const auth = basicAuth(params.email, params.apiToken);

  const res = await fetch(`https://api.bitbucket.org/2.0${params.path}`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: params.body ? JSON.stringify(params.body) : undefined
  });

  if (!res.ok) {
    throw new Error(`Bitbucket API error: ${res.status} ${await res.text()}`);
  }

  return (await res.json()) as T;
}

async function bitbucketPut<T>(params: {
  path: string;
  email: string;
  apiToken: string;
  body?: unknown;
}): Promise<T> {
  debugTokenUsage(`PUT ${params.path}`, params.email, params.apiToken);
  const auth = basicAuth(params.email, params.apiToken);

  const res = await fetch(`https://api.bitbucket.org/2.0${params.path}`, {
    method: 'PUT',
    headers: {
      Authorization: `Basic ${auth}`,
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: params.body ? JSON.stringify(params.body) : undefined
  });

  if (!res.ok) {
    throw new Error(`Bitbucket API error: ${res.status} ${await res.text()}`);
  }

  return (await res.json()) as T;
}

async function probeToken(email: string, apiToken: string): Promise<boolean> {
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

export function buildUpdatePullRequestPayload(input: PullRequestUpdateInput) {
  return Object.fromEntries(
    Object.entries({
      title: input.title,
      description: input.description,
      draft: input.draft
    }).filter(([, value]) => value !== undefined)
  );
}

export function buildMergePullRequestPayload(input: PullRequestMergeInput) {
  return Object.fromEntries(
    Object.entries({
      close_source_branch: input.closeSourceBranch,
      merge_strategy: input.mergeStrategy
    }).filter(([, value]) => value !== undefined)
  );
}

export async function createPullRequest(params: {
  workspace: string;
  repoSlug: string;
  email: string;
  apiToken: string;
  input: PullRequestCreateInput;
}): Promise<BitbucketCreatePullRequestResponse> {
  const payload = buildCreatePullRequestPayload(params.input);

  return bitbucketPost<BitbucketCreatePullRequestResponse>({
    path: `/repositories/${params.workspace}/${params.repoSlug}/pullrequests`,
    email: params.email,
    apiToken: params.apiToken,
    body: payload
  });
}

export async function updatePullRequest(params: {
  workspace: string;
  repoSlug: string;
  pullRequestId: number;
  email: string;
  apiToken: string;
  input: PullRequestUpdateInput;
}): Promise<BitbucketPullRequest> {
  return bitbucketPut<BitbucketPullRequest>({
    path: `/repositories/${params.workspace}/${params.repoSlug}/pullrequests/${params.pullRequestId}`,
    email: params.email,
    apiToken: params.apiToken,
    body: buildUpdatePullRequestPayload(params.input)
  });
}

export async function listOpenPullRequests(params: {
  workspace: string;
  repoSlug: string;
  email: string;
  apiToken: string;
}): Promise<BitbucketPullRequest[]> {
  const query = new URLSearchParams({
    state: 'OPEN',
    pagelen: '50'
  });

  const data = await bitbucketGet<{ values?: BitbucketPullRequest[] }>({
    path: `/repositories/${params.workspace}/${params.repoSlug}/pullrequests?${query.toString()}`,
    email: params.email,
    apiToken: params.apiToken
  });

  return data.values ?? [];
}

export async function getPullRequest(params: {
  workspace: string;
  repoSlug: string;
  pullRequestId: number;
  email: string;
  apiToken: string;
}): Promise<BitbucketPullRequest> {
  return bitbucketGet<BitbucketPullRequest>({
    path: `/repositories/${params.workspace}/${params.repoSlug}/pullrequests/${params.pullRequestId}`,
    email: params.email,
    apiToken: params.apiToken
  });
}

export async function listPullRequestApprovals(params: {
  workspace: string;
  repoSlug: string;
  pullRequestId: number;
  email: string;
  apiToken: string;
}): Promise<BitbucketPullRequestActivityEntry[]> {
  const data = await bitbucketGet<{ values?: BitbucketPullRequestActivityEntry[] }>({
    path: `/repositories/${params.workspace}/${params.repoSlug}/pullrequests/${params.pullRequestId}/activity?pagelen=50`,
    email: params.email,
    apiToken: params.apiToken
  });

  return data.values ?? [];
}

export async function approvePullRequest(params: {
  workspace: string;
  repoSlug: string;
  pullRequestId: number;
  email: string;
  apiToken: string;
}): Promise<void> {
  await bitbucketPost<unknown>({
    path: `/repositories/${params.workspace}/${params.repoSlug}/pullrequests/${params.pullRequestId}/approve`,
    email: params.email,
    apiToken: params.apiToken
  });
}

export async function mergePullRequest(params: {
  workspace: string;
  repoSlug: string;
  pullRequestId: number;
  email: string;
  apiToken: string;
  input: PullRequestMergeInput;
}): Promise<BitbucketPullRequest> {
  return bitbucketPost<BitbucketPullRequest>({
    path: `/repositories/${params.workspace}/${params.repoSlug}/pullrequests/${params.pullRequestId}/merge`,
    email: params.email,
    apiToken: params.apiToken,
    body: buildMergePullRequestPayload(params.input)
  });
}

export async function getPullRequestChecks(params: {
  workspace: string;
  repoSlug: string;
  pullRequestId: number;
  email: string;
  apiToken: string;
}): Promise<BitbucketCommitStatus[]> {
  const pr = await getPullRequest(params);
  const sourceCommitHash = (pr as { source?: { commit?: { hash?: string } } }).source?.commit?.hash;

  if (!sourceCommitHash) {
    return [];
  }

  const data = await bitbucketGet<{ values?: BitbucketCommitStatus[] }>({
    path: `/repositories/${params.workspace}/${params.repoSlug}/commit/${sourceCommitHash}/statuses?pagelen=50`,
    email: params.email,
    apiToken: params.apiToken
  });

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

export async function getCurrentAuthenticatedUserDetails(
  email: string,
  apiToken: string
): Promise<BitbucketUserResponse> {
  debugTokenUsage('getCurrentAuthenticatedUserDetails', email, apiToken);
  const auth = basicAuth(email, apiToken);

  const res = await fetch('https://api.bitbucket.org/2.0/user', {
    method: 'GET',
    headers: {
      Authorization: `Basic ${auth}`,
      Accept: 'application/json'
    }
  });

  if (!res.ok) {
    throw new Error(`Authentication failed (${res.status}). Check your Bitbucket API token scopes.`);
  }

  return (await res.json()) as BitbucketUserResponse;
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
