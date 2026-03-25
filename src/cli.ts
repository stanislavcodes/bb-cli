import { command, run, string } from '@drizzle-team/brocli';
import { createPullRequest, listOpenPullRequests } from './bitbucket.js';
import { getAuthStatus, resolveBitbucketCredentials } from './env.js';
import { getCurrentBranch, getOriginUrl, parseBitbucketOriginUrl } from './git.js';

const createPrCommand = command({
  name: 'create',
  desc: 'Create a pull request in Bitbucket from the current branch',
  options: {
    title: string().required().desc('Pull request title'),
    description: string().desc('Pull request description'),
    dest: string().default('main').desc('Destination branch (default: main)')
  },
  handler: async (opts) => {
    const sourceBranch = getCurrentBranch();
    const origin = getOriginUrl();
    const { workspace, repoSlug } = parseBitbucketOriginUrl(origin);
    const { email, apiToken } = resolveBitbucketCredentials(process.env);

    const pr = await createPullRequest({
      workspace,
      repoSlug,
      email,
      apiToken,
      input: {
        title: opts.title,
        description: opts.description,
        sourceBranch,
        destinationBranch: opts.dest
      }
    });

    const url = pr.links?.html?.href;
    if (url) {
      console.log(`PR created: ${url}`);
      return;
    }

    console.log(`PR created with id ${pr.id}`);
  }
});

const listPrCommand = command({
  name: 'list',
  desc: 'List open pull requests for the current repository',
  handler: async () => {
    const origin = getOriginUrl();
    const { workspace, repoSlug } = parseBitbucketOriginUrl(origin);
    const { email, apiToken } = resolveBitbucketCredentials(process.env);

    const prs = await listOpenPullRequests({
      workspace,
      repoSlug,
      email,
      apiToken
    });

    if (prs.length === 0) {
      console.log('No open pull requests.');
      return;
    }

    for (const pr of prs) {
      const source = pr.source?.branch?.name ?? '?';
      const destination = pr.destination?.branch?.name ?? '?';
      const url = pr.links?.html?.href ?? '';
      console.log(`#${pr.id} ${pr.title} (${source} -> ${destination})${url ? ` ${url}` : ''}`);
    }
  }
});

const prCommand = command({
  name: 'pr',
  desc: 'Pull request commands',
  subcommands: [createPrCommand, listPrCommand]
});

const authStatusCommand = command({
  name: 'status',
  desc: 'Show current authentication status',
  handler: () => {
    const status = getAuthStatus(process.env);
    if (!status.loggedIn) {
      console.log('Not authenticated. Configure /etc/bb-cli/credentials.env or export BITBUCKET_EMAIL and BITBUCKET_API_TOKEN.');
      return;
    }

    if (status.source === 'file') {
      console.log(`Authenticated via credentials file (${status.filePath}) as ${status.email}.`);
      return;
    }

    console.log(`Authenticated via environment variables as ${status.email}.`);
  }
});

const authCommand = command({
  name: 'auth',
  desc: 'Authentication commands',
  subcommands: [authStatusCommand]
});

export async function runCli(argv: string[]): Promise<void> {
  try {
    await run([prCommand, authCommand], {
      name: 'bb',
      description: 'Bitbucket local CLI',
      version: '0.1.0',
      argSource: ['node', 'bb', ...argv]
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown CLI error';
    console.error(`Error: ${message}`);
    process.exitCode = 1;
  }
}
