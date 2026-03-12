/**
 * GitHub API response types for repositories, workflow runs, and aggregated data.
 */

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  owner: {
    login: string;
    type: string;
  };
  pushed_at: string;
  private: boolean;
}

export interface WorkflowRun {
  id: number;
  name: string;
  workflow_id: number;
  run_number: number;
  status: string;
  conclusion: string | null;
  run_started_at: string;
  updated_at: string;
  repository: {
    full_name: string;
  };
  head_branch: string;
}

/**
 * Workflow job with runner information.
 * Used for future enhancement to fetch actual runner types per job.
 * MVP defaults all runs to Ubuntu (1x multiplier).
 */
export interface WorkflowJob {
  id: number;
  run_id: number;
  status: string;
  conclusion: string | null;
  started_at: string;
  completed_at: string;
  name: string;
  labels: string[]; // Runner labels like ["ubuntu-latest"], ["macos-13"]
}

export interface WorkflowRunsResponse {
  total_count: number;
  workflow_runs: WorkflowRun[];
}

export type RunnerType = 'ubuntu' | 'windows' | 'macos';

export interface WorkflowMinutes {
  workflowName: string;
  minutes: number;
  runCount: number;
}

export interface RepoMinutes {
  repoFullName: string;
  repoOwner: string;
  totalMinutes: number;
  workflows: WorkflowMinutes[];
}

export interface ScanProgress {
  type: 'progress' | 'repo_complete' | 'done' | 'error';
  current?: number;
  total?: number;
  repoName?: string;
  error?: string;
}

export interface ScanOptions {
  token: string;
  runLimit: number;
  orgFilter?: string;
  repoLimit: number;
}

export interface ScanResult {
  repos: RepoMinutes[];
  totalReposScanned: number;
  errors: string[];
}

/**
 * GitHub Device Flow API response when initiating device authentication.
 */
export interface DeviceCodeResponse {
  device_code: string;
  user_code: string;
  verification_uri: string;
  expires_in: number;
  interval: number;
}

/**
 * GitHub API response when successfully polling for access token.
 */
export interface AccessTokenResponse {
  access_token: string;
  token_type: string;
  scope: string;
}

/**
 * Discriminated union for type-safe handling of device flow polling results.
 * Represents the possible outcomes when polling for access token in device flow.
 */
export type DeviceFlowPollResult =
  | { status: 'pending' }
  | { status: 'slow_down'; newInterval: number }
  | { status: 'success'; accessToken: string }
  | { status: 'error'; error: string };

/**
 * Quota usage for billing period
 */
export interface QuotaUsage {
  totalQuota: number;
  usedMinutes: number;
  remainingMinutes: number;
  percentageUsed: number;
  billingPeriod: {
    start: Date;
    end: Date;
  };
  repoBreakdown: RepoUsage[];
}

/**
 * Per-repo usage for pie chart breakdown
 */
export interface RepoUsage {
  repoFullName: string;
  minutes: number;
  percentageOfUsed: number;
  color: string;
}

/**
 * Authenticated user info from GitHub API
 */
export interface GitHubUser {
  login: string;
  id: number;
  type: string;
}
