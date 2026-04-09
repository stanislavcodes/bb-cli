export type PullRequestCreateInput = {
  title: string;
  description?: string;
  sourceBranch: string;
  destinationBranch: string;
};

export type PullRequestUpdateInput = {
  title?: string;
  description?: string;
  draft?: boolean;
};

export type PullRequestMergeInput = {
  closeSourceBranch?: boolean;
  mergeStrategy?: string;
};

export type BitbucketCreatePullRequestResponse = {
  id: number;
  links?: {
    html?: {
      href?: string;
    };
  };
};

export type BitbucketPullRequest = {
  id: number;
  title: string;
  description?: string;
  draft?: boolean;
  state?: string;
  source?: {
    branch?: {
      name?: string;
    };
  };
  destination?: {
    branch?: {
      name?: string;
    };
  };
  author?: {
    display_name?: string;
    nickname?: string;
    username?: string;
  };
  links?: {
    html?: {
      href?: string;
    };
  };
};

export type BitbucketPullRequestActivityEntry = {
  approval?: {
    user?: {
      uuid?: string;
      display_name?: string;
      nickname?: string;
      username?: string;
    };
    date?: string;
  };
};

export type BitbucketCommitStatus = {
  key?: string;
  state?: string;
  name?: string;
  description?: string;
  url?: string;
};
