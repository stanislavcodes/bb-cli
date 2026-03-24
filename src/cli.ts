import { command, run, string } from '@drizzle-team/brocli';
import { createPullRequest } from './bitbucket.js';
import { getBitbucketCredentials } from './env.js';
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
    const { username, appPassword } = getBitbucketCredentials(process.env);

    const pr = await createPullRequest({
      workspace,
      repoSlug,
      username,
      appPassword,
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

export async function runCli(argv: string[]): Promise<void> {
  try {
    await run([prCommand], {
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
