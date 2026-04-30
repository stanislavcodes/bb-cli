import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  boolean,
  command,
  positional,
  run,
  string,
} from "@drizzle-team/brocli";
import {
  approvePullRequest,
  createPullRequest,
  getCurrentAuthenticatedUserDetails,
  getPullRequest,
  getPullRequestChecks,
  listOpenPullRequests,
  listPullRequestApprovals,
  mergePullRequest,
  updatePullRequest,
} from "./bitbucket.js";
import { getAuthStatus, resolveBitbucketCredentials } from "./env.js";
import {
  getCurrentBranch,
  getOriginUrl,
  parseBitbucketOriginUrl,
} from "./git.js";
import type { BitbucketPullRequest } from "./types.js";

export type PrEditSelector =
  | { kind: "current-branch" }
  | { kind: "id"; pullRequestId: number }
  | { kind: "url"; workspace: string; repoSlug: string; pullRequestId: number }
  | { kind: "branch"; branch: string };

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function findPackageJsonDir(start: string): string {
  let dir = start;
  for (let i = 0; i < 5; i++) {
    try {
      readFileSync(join(dir, 'package.json'), 'utf8');
      return dir;
    } catch {
      dir = dirname(dir);
    }
  }
  throw new Error('Could not find package.json');
}

const pkgVersion = JSON.parse(
  readFileSync(join(findPackageJsonDir(__dirname), 'package.json'), 'utf8')
).version as string;

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  const maskedLocal =
    local.length <= 2
      ? "*".repeat(local.length)
      : local[0] + "*".repeat(local.length - 2) + local[local.length - 1];
  return `${maskedLocal}@${domain}`;
}

function formatPrLine(pr: {
  id: number;
  title: string;
  source?: { branch?: { name?: string } };
  destination?: { branch?: { name?: string } };
  links?: { html?: { href?: string } };
}): string {
  const source = pr.source?.branch?.name ?? "?";
  const destination = pr.destination?.branch?.name ?? "?";
  const url = pr.links?.html?.href ?? "";
  return `#${pr.id} ${pr.title} (${source} -> ${destination})${url ? ` ${url}` : ""}`;
}

export function formatPrDetails(pr: BitbucketPullRequest): string[] {
  const lines = [formatPrLine(pr)];

  if (pr.state) {
    lines.push(`State: ${pr.state}`);
  }

  const author =
    pr.author?.display_name ?? pr.author?.nickname ?? pr.author?.username;
  if (author) {
    lines.push(`Author: ${author}`);
  }

  lines.push("Description:");
  lines.push(pr.description?.trimEnd() || "(empty)");

  return lines;
}

function getRepoContext(): { workspace: string; repoSlug: string } {
  const origin = getOriginUrl();
  return parseBitbucketOriginUrl(origin);
}

function parsePullRequestId(rawId: string): number {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error(
      `Invalid pull request id: ${rawId}. Use a positive integer.`,
    );
  }

  return id;
}

export function parseBitbucketPullRequestUrl(raw: string): {
  workspace: string;
  repoSlug: string;
  pullRequestId: number;
} | null {
  let url: URL;

  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  if (url.hostname.toLowerCase() !== "bitbucket.org") {
    return null;
  }

  const match = url.pathname.match(
    /^\/([^/]+)\/([^/]+)\/pull-requests\/(\d+)(?:\/.*)?$/,
  );
  if (!match) {
    return null;
  }

  return {
    workspace: match[1],
    repoSlug: match[2],
    pullRequestId: parsePullRequestId(match[3]),
  };
}

export function parsePrEditSelector(raw?: string): PrEditSelector {
  if (!raw) {
    return { kind: "current-branch" };
  }

  const parsedUrl = parseBitbucketPullRequestUrl(raw);
  if (parsedUrl) {
    return { kind: "url", ...parsedUrl };
  }

  if (/^\d+$/.test(raw)) {
    return { kind: "id", pullRequestId: parsePullRequestId(raw) };
  }

  return { kind: "branch", branch: raw };
}

export function assertValidPrEditFlags(opts: {
  title?: string;
  body?: string;
  draft?: boolean;
  ready?: boolean;
}): void {
  if (
    opts.title === undefined &&
    opts.body === undefined &&
    opts.draft !== true &&
    opts.ready !== true
  ) {
    throw new Error(
      "Nothing to edit. Provide at least one of --title, --body, --draft, or --ready.",
    );
  }

  if (opts.draft && opts.ready) {
    throw new Error("--draft and --ready cannot be used together.");
  }
}

export function resolveSingleOpenPullRequestForBranch(
  prs: BitbucketPullRequest[],
  branch: string,
): BitbucketPullRequest {
  const matches = prs.filter((pr) => pr.source?.branch?.name === branch);

  if (matches.length === 0) {
    throw new Error(`No open pull request found for branch ${branch}.`);
  }

  if (matches.length > 1) {
    throw new Error(
      `Multiple open pull requests found for branch ${branch}. Pass a pull request id instead.`,
    );
  }

  return matches[0];
}

export function resolvePrMergeOptions(opts: {
  closeSourceBranch?: boolean;
  mergeStrategy?: string;
}): { closeSourceBranch: boolean; mergeStrategy?: string } {
  return {
    closeSourceBranch: opts.closeSourceBranch ?? true,
    mergeStrategy: opts.mergeStrategy,
  };
}

export async function editPullRequest(
  opts: {
    selector?: string;
    title?: string;
    body?: string;
    draft?: boolean;
    ready?: boolean;
    workspace: string;
    repoSlug: string;
    email: string;
    apiToken: string;
  },
  deps: {
    getCurrentBranch: () => string;
    listOpenPullRequests: typeof listOpenPullRequests;
    getPullRequest: typeof getPullRequest;
    updatePullRequest: typeof updatePullRequest;
  } = {
    getCurrentBranch,
    listOpenPullRequests,
    getPullRequest,
    updatePullRequest,
  },
): Promise<BitbucketPullRequest> {
  assertValidPrEditFlags(opts);

  const selector = parsePrEditSelector(opts.selector);

  let pr: BitbucketPullRequest;

  if (selector.kind === "current-branch") {
    const branch = deps.getCurrentBranch();
    const prs = await deps.listOpenPullRequests({
      workspace: opts.workspace,
      repoSlug: opts.repoSlug,
      email: opts.email,
      apiToken: opts.apiToken,
    });
    pr = resolveSingleOpenPullRequestForBranch(prs, branch);
  } else if (selector.kind === "branch") {
    const prs = await deps.listOpenPullRequests({
      workspace: opts.workspace,
      repoSlug: opts.repoSlug,
      email: opts.email,
      apiToken: opts.apiToken,
    });
    pr = resolveSingleOpenPullRequestForBranch(prs, selector.branch);
  } else if (selector.kind === "url") {
    if (
      selector.workspace !== opts.workspace ||
      selector.repoSlug !== opts.repoSlug
    ) {
      throw new Error(
        "Pull request URL must belong to the current repository.",
      );
    }

    pr = await deps.getPullRequest({
      workspace: opts.workspace,
      repoSlug: opts.repoSlug,
      pullRequestId: selector.pullRequestId,
      email: opts.email,
      apiToken: opts.apiToken,
    });
  } else {
    pr = await deps.getPullRequest({
      workspace: opts.workspace,
      repoSlug: opts.repoSlug,
      pullRequestId: selector.pullRequestId,
      email: opts.email,
      apiToken: opts.apiToken,
    });
  }

  if (pr.state && pr.state !== "OPEN") {
    throw new Error("Only open pull requests can be edited.");
  }

  return deps.updatePullRequest({
    workspace: opts.workspace,
    repoSlug: opts.repoSlug,
    pullRequestId: pr.id,
    email: opts.email,
    apiToken: opts.apiToken,
    input: {
      title: opts.title,
      description: opts.body,
      draft: opts.draft ? true : opts.ready ? false : undefined,
    },
  });
}

const createPrCommand = command({
  name: "create",
  desc: "Create a pull request in Bitbucket from the current branch",
  options: {
    title: string().required().desc("Pull request title"),
    description: string().desc("Pull request description"),
    dest: string().default("main").desc("Destination branch (default: main)"),
  },
  handler: async (opts) => {
    const sourceBranch = getCurrentBranch();
    const { workspace, repoSlug } = getRepoContext();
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
        destinationBranch: opts.dest,
      },
    });

    const url = pr.links?.html?.href;
    if (url) {
      console.log(`PR created: ${url}`);
      return;
    }

    console.log(`PR created with id ${pr.id}`);
  },
});

const listPrCommand = command({
  name: "list",
  desc: "List open pull requests for the current repository",
  handler: async () => {
    const { workspace, repoSlug } = getRepoContext();
    const { email, apiToken } = resolveBitbucketCredentials(process.env);

    const prs = await listOpenPullRequests({
      workspace,
      repoSlug,
      email,
      apiToken,
    });

    if (prs.length === 0) {
      console.log("No open pull requests.");
      return;
    }

    for (const pr of prs) {
      console.log(formatPrLine(pr));
    }
  },
});

const viewPrCommand = command({
  name: "view",
  desc: "View details of a pull request",
  options: {
    id: positional("id").required().desc("Pull request id"),
  },
  handler: async (opts) => {
    const { workspace, repoSlug } = getRepoContext();
    const { email, apiToken } = resolveBitbucketCredentials(process.env);
    const pullRequestId = parsePullRequestId(opts.id);

    const pr = await getPullRequest({
      workspace,
      repoSlug,
      pullRequestId,
      email,
      apiToken,
    });

    console.log(formatPrDetails(pr).join("\n"));
  },
});

const statusPrCommand = command({
  name: "status",
  desc: "Show pull request status for current repository (opened by me / awaiting my review)",
  handler: async () => {
    const { workspace, repoSlug } = getRepoContext();
    const { email, apiToken } = resolveBitbucketCredentials(process.env);

    const [me, openPrs] = await Promise.all([
      getCurrentAuthenticatedUserDetails(email, apiToken),
      listOpenPullRequests({ workspace, repoSlug, email, apiToken }),
    ]);

    const myUuid = me.uuid;

    const openedByMe = openPrs.filter(
      (pr) =>
        pr.author?.username === me.username ||
        pr.author?.nickname === me.nickname ||
        pr.author?.display_name === me.display_name,
    );

    const awaitingMyReview: typeof openPrs = [];

    if (myUuid) {
      for (const pr of openPrs) {
        if (openedByMe.some((mine) => mine.id === pr.id)) {
          continue;
        }

        const activities = await listPullRequestApprovals({
          workspace,
          repoSlug,
          pullRequestId: pr.id,
          email,
          apiToken,
        });

        const approvedByMe = activities.some(
          (entry) => entry.approval?.user?.uuid === myUuid,
        );
        if (!approvedByMe) {
          awaitingMyReview.push(pr);
        }
      }
    }

    console.log("Opened by me:");
    if (openedByMe.length === 0) {
      console.log("  (none)");
    } else {
      for (const pr of openedByMe) {
        console.log(`  ${formatPrLine(pr)}`);
      }
    }

    console.log("Awaiting my review:");
    if (!myUuid) {
      console.log(
        "  (cannot determine reviewer identity from API user payload)",
      );
    } else if (awaitingMyReview.length === 0) {
      console.log("  (none)");
    } else {
      for (const pr of awaitingMyReview) {
        console.log(`  ${formatPrLine(pr)}`);
      }
    }
  },
});

const checksPrCommand = command({
  name: "checks",
  desc: "Show CI/build checks for a pull request",
  options: {
    id: positional("id").required().desc("Pull request id"),
  },
  handler: async (opts) => {
    const { workspace, repoSlug } = getRepoContext();
    const { email, apiToken } = resolveBitbucketCredentials(process.env);
    const pullRequestId = parsePullRequestId(opts.id);

    const statuses = await getPullRequestChecks({
      workspace,
      repoSlug,
      pullRequestId,
      email,
      apiToken,
    });

    if (statuses.length === 0) {
      console.log("No checks found for this pull request.");
      return;
    }

    for (const status of statuses) {
      const state = status.state ?? "UNKNOWN";
      const name = status.name ?? status.key ?? "unnamed-check";
      const description = status.description ? ` - ${status.description}` : "";
      console.log(`[${state}] ${name}${description}`);
      if (status.url) {
        console.log(`  ${status.url}`);
      }
    }
  },
});

const approvePrCommand = command({
  name: "approve",
  desc: "Approve a pull request",
  options: {
    id: positional("id").required().desc("Pull request id"),
  },
  handler: async (opts) => {
    const { workspace, repoSlug } = getRepoContext();
    const { email, apiToken } = resolveBitbucketCredentials(process.env);
    const pullRequestId = parsePullRequestId(opts.id);

    await approvePullRequest({
      workspace,
      repoSlug,
      pullRequestId,
      email,
      apiToken,
    });

    console.log(`Approved PR #${pullRequestId}.`);
  },
});

const mergePrCommand = command({
  name: "merge",
  desc: "Merge a pull request",
  options: {
    id: positional("id").required().desc("Pull request id"),
    closeSourceBranch: boolean()
      .default(true)
      .desc("Close the source branch after merge (default: true)"),
    mergeStrategy: string().desc("Bitbucket merge strategy to use"),
  },
  handler: async (opts) => {
    const { workspace, repoSlug } = getRepoContext();
    const { email, apiToken } = resolveBitbucketCredentials(process.env);
    const pullRequestId = parsePullRequestId(opts.id);

    const mergedPr = await mergePullRequest({
      workspace,
      repoSlug,
      pullRequestId,
      email,
      apiToken,
      input: resolvePrMergeOptions(opts),
    });

    const url = mergedPr.links?.html?.href;
    if (url) {
      console.log(`Merged PR #${pullRequestId}: ${url}`);
      return;
    }

    console.log(`Merged PR #${pullRequestId}.`);
  },
});

const editPrCommand = command({
  name: "edit",
  desc: "Edit a pull request",
  options: {
    selector: positional("number|url|branch").desc("Pull request selector"),
    title: string().alias("t").desc("Set the new title"),
    body: string().alias("b").desc("Set the new body"),
    draft: boolean().desc("Mark the pull request as draft"),
    ready: boolean().desc("Mark the pull request as ready for review"),
  },
  handler: async (opts) => {
    const { workspace, repoSlug } = getRepoContext();
    const { email, apiToken } = resolveBitbucketCredentials(process.env);

    const pr = await editPullRequest({
      ...opts,
      workspace,
      repoSlug,
      email,
      apiToken,
    });

    const url = pr.links?.html?.href;
    if (url) {
      console.log(`PR updated: ${url}`);
      return;
    }

    console.log(`PR #${pr.id} updated.`);
  },
});

const prCommand = command({
  name: "pr",
  desc: "Pull request commands",
  subcommands: [
    createPrCommand,
    listPrCommand,
    viewPrCommand,
    statusPrCommand,
    checksPrCommand,
    approvePrCommand,
    mergePrCommand,
    editPrCommand,
  ],
});

const authStatusCommand = command({
  name: "status",
  desc: "Show current authentication status",
  handler: () => {
    const status = getAuthStatus(process.env);
    if (!status.loggedIn) {
      console.log(
        "Not authenticated. Create a .env (or .env.local) file in the project directory, configure ~/.config/bb-cli/credentials.env, or export BITBUCKET_EMAIL and BITBUCKET_API_TOKEN.",
      );
      return;
    }

    const maskedEmail = maskEmail(status.email!);
    if (status.source === "local") {
      console.log(
        `Authenticated via local env file (${status.filePath}) as ${maskedEmail}.`,
      );
      return;
    }
    if (status.source === "file") {
      console.log(
        `Authenticated via credentials file (${status.filePath}) as ${maskedEmail}.`,
      );
      return;
    }

    console.log(`Authenticated via environment variables as ${maskedEmail}.`);
  },
});

const authCommand = command({
  name: "auth",
  desc: "Authentication commands",
  subcommands: [authStatusCommand],
});

export async function runCli(argv: string[]): Promise<void> {
  try {
    await run([prCommand, authCommand], {
      name: "bb",
      description: "Bitbucket local CLI",
      version: pkgVersion,
      argSource: ["node", "bb", ...argv],
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown CLI error";
    console.error(`Error: ${message}`);
    process.exitCode = 1;
  }
}
