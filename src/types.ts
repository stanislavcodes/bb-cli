export type PullRequestCreateInput = {
  title: string;
  description?: string;
  sourceBranch: string;
  destinationBranch: string;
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
  links?: {
    html?: {
      href?: string;
    };
  };
};
