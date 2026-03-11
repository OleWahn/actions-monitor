import { WorkflowRun, RunnerType } from '../types/github';

const MULTIPLIERS: Record<RunnerType, number> = {
  ubuntu: 1,
  windows: 2,
  macos: 10,
};

/**
 * Detect runner type from workflow run labels.
 * Labels typically look like: ["ubuntu-latest"], ["windows-2022"], ["macos-13"]
 *
 * @param labels - Array of runner labels from GitHub API
 * @returns Detected runner type, defaults to 'ubuntu' if unknown
 */
export function detectRunnerType(labels: string[]): RunnerType {
  const labelStr = labels.join(',').toLowerCase();

  if (labelStr.includes('ubuntu') || labelStr.includes('linux')) {
    return 'ubuntu';
  }

  if (labelStr.includes('windows')) {
    return 'windows';
  }

  if (labelStr.includes('macos')) {
    return 'macos';
  }

  // Default to ubuntu (most common)
  return 'ubuntu';
}

/**
 * Get billing multiplier for a runner type.
 *
 * @param runnerType - Type of runner
 * @returns Billing multiplier
 */
export function getMultiplier(runnerType: RunnerType): number {
  return MULTIPLIERS[runnerType];
}

/**
 * Calculate weighted minutes for a workflow run based on runner type.
 * Duration is calculated from run_started_at to updated_at, rounded up to nearest minute.
 *
 * @param run - Workflow run from GitHub API
 * @param labels - Runner labels (from workflow job or inferred)
 * @returns Weighted minutes (duration * multiplier)
 */
export function calculateWeightedMinutes(
  run: WorkflowRun,
  labels: string[]
): number {
  const startTime = new Date(run.run_started_at).getTime();
  const endTime = new Date(run.updated_at).getTime();
  const durationMs = endTime - startTime;

  // Convert to minutes and round up
  const minutes = Math.ceil(durationMs / 60000);

  // Apply multiplier based on runner type
  const runnerType = detectRunnerType(labels);
  const multiplier = getMultiplier(runnerType);

  return minutes * multiplier;
}
