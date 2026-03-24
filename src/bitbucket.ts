import type {
  BitbucketCreatePullRequestResponse,
  PullRequestCreateInput
} from './types.js';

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
  username: string;
  appPassword: string;
  input: PullRequestCreateInput;
}): Promise<BitbucketCreatePullRequestResponse> {
  const payload = buildCreatePullRequestPayload(params.input);
  const auth = Buffer.from(`${params.username}:${params.appPassword}`).toString('base64');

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
