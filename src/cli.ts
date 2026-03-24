import { command, run, string } from '@drizzle-team/brocli';
import { createPullRequest } from './bitbucket.js';
import {
  getAuthStatus,
  loginBitbucketInteractive,
  logoutBitbucket,
  resolveBitbucketCredentials
} from './auth/service.js';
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
    const { apiToken } = await resolveBitbucketCredentials(process.env);

    const pr = await createPullRequest({
      workspace,
      repoSlug,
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

const prCommand = command({
  name: 'pr',
  desc: 'Pull request commands',
  subcommands: [createPrCommand]
});

const authLoginCommand = command({
  name: 'login',
  desc: 'Log in interactively and store API token in secure OS keyring',
  handler: async () => {
    const { username } = await loginBitbucketInteractive();
    if (username) {
      console.log(`Logged in as ${username}. API token stored securely.`);
      return;
    }

    console.log('Logged in. API token stored securely.');
  }
});

const authStatusCommand = command({
  name: 'status',
  desc: 'Show current authentication status',
  handler: async () => {
    const status = await getAuthStatus(process.env);
    if (!status.loggedIn) {
      console.log('Not logged in. Run `bb auth login`.');
      return;
    }

    const userPart = status.username ? ` as ${status.username}` : '';

    if (status.source === 'env') {
      console.log(`Logged in via BITBUCKET_API_TOKEN${userPart}.`);
      return;
    }

    console.log(`Logged in via secure keyring${userPart}.`);
  }
});

const authLogoutCommand = command({
  name: 'logout',
  desc: 'Remove stored secure credentials',
  handler: async () => {
    const removed = await logoutBitbucket();
    if (!removed) {
      console.log('Already logged out.');
      return;
    }

    console.log('Logged out. Stored credentials removed from secure keyring.');
  }
});

const authCommand = command({
  name: 'auth',
  desc: 'Authentication commands',
  subcommands: [authLoginCommand, authStatusCommand, authLogoutCommand]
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
