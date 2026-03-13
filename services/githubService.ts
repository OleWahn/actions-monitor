import { GitHubRepo, WorkflowRun, WorkflowRunsResponse, ScanOptions, ScanProgress, RepoMinutes, WorkflowMinutes, GitHubUser, QuotaUsage, RepoUsage } from '../types/github';
import { calculateWeightedMinutes } from '../utils/runnerMultipliers';

const GITHUB_API_BASE = 'https://api.github.com';

// Color palette for repo breakdown pie chart
const REPO_COLORS = [
  '#58a6ff', // Blue
  '#bc8cff', // Purple
  '#ffa657', // Orange
  '#f778ba', // Pink
  '#56d364', // Green
  '#ffd33d', // Yellow
];

const OTHER_COLOR = '#8b949e'; // Gray
const THRESHOLD_PERCENTAGE = 5; // Repos using >5% get individual slices

/**
 * Fetch current authenticated user info
 */
export async function fetchCurrentUser(token: string): Promise<GitHubUser> {
  const response = await fetch(`${GITHUB_API_BASE}/user`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/vnd.github.v3+json'
    }
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized - token may be invalid or expired');
    }
    throw new Error(`GitHub API error: ${response.status}`);
  }

  return await response.json();
}

/**
 * Fetch only personal repos (owner.login === currentUser && owner.type === 'User')
 */
export async function fetchPersonalRepos(
  token: string,
  currentUserLogin: string,
  limit: number = 100
): Promise<GitHubRepo[]> {
  const response = await fetch(
    `${GITHUB_API_BASE}/user/repos?sort=pushed&per_page=${limit}&affiliation=owner`,
    {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github.v3+json'
      }
    }
  );

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized - token may be invalid or expired');
    }
    if (response.status === 403) {
      throw new Error('Rate limit exceeded');
    }
    throw new Error(`GitHub API error: ${response.status}`);
  }

  const allRepos = await response.json();

  // Filter to only personal repos
  return allRepos.filter((repo: GitHubRepo) =>
    repo.owner.login === currentUserLogin && repo.owner.type === 'User'
  );
}

/**
 * Fetch repositories accessible by token, sorted by recent push
 */
export async function fetchRepositories(
  token: string,
  limit: number = 30
): Promise<GitHubRepo[]> {
  const response = await fetch(
    `${GITHUB_API_BASE}/user/repos?sort=pushed&per_page=${limit}&affiliation=owner,collaborator`,
    {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github.v3+json'
      }
    }
  );

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Unauthorized - token may be invalid or expired');
    }
    if (response.status === 403) {
      throw new Error('Rate limit exceeded');
    }
    throw new Error(`GitHub API error: ${response.status}`);
  }

  return await response.json();
}

/**
 * Fetch workflow runs for a repository in the last 30 days
 */
export async function fetchWorkflowRuns(
  token: string,
  repoFullName: string,
  limit: number = 100
): Promise<WorkflowRun[]> {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const createdFilter = `>=${thirtyDaysAgo.toISOString()}`;

  const response = await fetch(
    `${GITHUB_API_BASE}/repos/${repoFullName}/actions/runs?created=${encodeURIComponent(createdFilter)}&per_page=${limit}`,
    {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/vnd.github.v3+json'
      }
    }
  );

  if (!response.ok) {
    // Don't throw on 404 - repo might not have actions
    if (response.status === 404) {
      return [];
    }
    if (response.status === 403) {
      throw new Error('Rate limit exceeded');
    }
    throw new Error(`GitHub API error: ${response.status}`);
  }

  const data: WorkflowRunsResponse = await response.json();
  return data.workflow_runs;
}

/**
 * Calculate minutes for all runs (MVP: defaults to Ubuntu multiplier)
 */
export function aggregateRunMinutes(runs: WorkflowRun[]): Map<string, number> {
  const workflowMinutes = new Map<string, number>();

  for (const run of runs) {
    const minutes = calculateWeightedMinutes(run, ['ubuntu-latest']); // MVP: default to ubuntu
    const current = workflowMinutes.get(run.name) || 0;
    workflowMinutes.set(run.name, current + minutes);
  }

  return workflowMinutes;
}

/**
 * Calculate quota usage from repo minutes.
 * Groups repos using <=5% of total into "Other" slice.
 */
export function calculateQuotaUsage(
  repos: RepoMinutes[],
  billingPeriod: { start: Date; end: Date },
  totalQuota: number
): QuotaUsage {
  const usedMinutes = repos.reduce((sum, repo) => sum + repo.totalMinutes, 0);
  const remainingMinutes = Math.max(0, totalQuota - usedMinutes);
  const percentageUsed = totalQuota > 0 ? (usedMinutes / totalQuota) * 100 : 0;

  // Calculate repo breakdown with grouping
  const repoBreakdown: RepoUsage[] = [];
  const otherRepos: RepoMinutes[] = [];

  repos.forEach((repo) => {
    const percentageOfUsed = usedMinutes > 0 ? (repo.totalMinutes / usedMinutes) * 100 : 0;

    if (percentageOfUsed > THRESHOLD_PERCENTAGE) {
      repoBreakdown.push({
        repoFullName: repo.repoFullName,
        minutes: repo.totalMinutes,
        percentageOfUsed,
        color: REPO_COLORS[repoBreakdown.length % REPO_COLORS.length]
      });
    } else {
      otherRepos.push(repo);
    }
  });

  // Group small repos into "Other"
  if (otherRepos.length > 0) {
    const otherMinutes = otherRepos.reduce((sum, repo) => sum + repo.totalMinutes, 0);
    const otherPercentage = usedMinutes > 0 ? (otherMinutes / usedMinutes) * 100 : 0;

    repoBreakdown.push({
      repoFullName: 'Other',
      minutes: otherMinutes,
      percentageOfUsed: otherPercentage,
      color: OTHER_COLOR
    });
  }

  return {
    totalQuota,
    usedMinutes,
    remainingMinutes,
    percentageUsed,
    billingPeriod,
    repoBreakdown
  };
}

/**
 * Async generator to scan repositories and yield progress
 */
export async function* scanRepositories(
  options: ScanOptions
): AsyncGenerator<ScanProgress | RepoMinutes> {
  const repos = await fetchRepositories(options.token, options.repoLimit);

  for (let i = 0; i < repos.length; i++) {
    const repo = repos[i];

    // Yield progress
    yield {
      type: 'progress',
      current: i + 1,
      total: repos.length,
      repoName: repo.full_name
    };

    try {
      const runs = await fetchWorkflowRuns(options.token, repo.full_name, options.runLimit);
      const workflowMap = aggregateRunMinutes(runs);

      const workflows: WorkflowMinutes[] = Array.from(workflowMap.entries()).map(([name, minutes]) => ({
        workflowName: name,
        minutes,
        runCount: runs.filter(r => r.name === name).length
      }));

      const totalMinutes = workflows.reduce((sum, w) => sum + w.minutes, 0);

      // Yield repo result
      yield {
        repoFullName: repo.full_name,
        repoOwner: repo.owner.login,
        totalMinutes,
        workflows: workflows.sort((a, b) => b.minutes - a.minutes).slice(0, 10) // Top 10 workflows
      } as RepoMinutes;

    } catch (error) {
      // Yield error but continue scanning
      yield {
        type: 'error',
        repoName: repo.full_name,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Yield done
  yield { type: 'done' };
}
