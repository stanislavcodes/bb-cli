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
