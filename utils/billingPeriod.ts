/**
 * Billing period utilities for GitHub Actions quota tracking.
 * MVP: Hardcoded to 2000 minutes and first-to-last day of current month.
 */

export interface BillingPeriod {
  start: Date;
  end: Date;
}

/**
 * Get current billing period (first to last day of current month).
 *
 * @returns Object with start and end dates for current billing period
 *
 * @example
 * // On Dec 15, 2024
 * const period = getCurrentBillingPeriod();
 * // period.start = Dec 1, 2024 00:00:00
 * // period.end = Dec 31, 2024 23:59:59
 */
export function getCurrentBillingPeriod(): BillingPeriod {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  // First day of current month at 00:00:00
  const start = new Date(year, month, 1, 0, 0, 0, 0);

  // Last day of current month at 23:59:59
  // Getting day 0 of next month gives last day of current month
  const end = new Date(year, month + 1, 0, 23, 59, 59, 999);

  return { start, end };
}

/**
 * Get quota limit for billing period.
 * MVP: Hardcoded to 2000 minutes (GitHub free tier default).
 *
 * @returns Quota in minutes
 */
export function getQuotaForPeriod(): number {
  return 2000;
}
