# GitHub Actions Quota Tracking Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add quota tracking visualization showing personal repo Actions usage against billing period quota with two pie charts.

**Architecture:** Auto-scan personal repos on login, calculate usage from billing period start, display quota pie (used/remaining) and repo breakdown pie (which repos consume budget). Remove manual scan flow.

**Tech Stack:** React Native, TypeScript, react-native-svg, existing Expo architecture

---

## File Structure

### New Files
- `utils/billingPeriod.ts` - Pure functions for billing period calculation and quota constants
- `__tests__/utils/billingPeriod.test.ts` - Tests for billing period logic
- `components/PieChart.tsx` - Reusable SVG pie chart component
- `__tests__/components/PieChart.test.tsx` - Tests for pie chart rendering
- `components/QuotaDashboard.tsx` - Quota visualization container (two pie charts + summary)
- `__tests__/components/QuotaDashboard.test.tsx` - Tests for dashboard layout

### Modified Files
- `package.json` - Add react-native-svg dependency
- `services/githubService.ts` - Add repo filtering, date range support, quota calculation
- `__tests__/services/githubService.test.ts` - Tests for new filtering and quota logic
- `app/index.tsx` - Replace manual scan with auto-scan, add quota dashboard
- `types/github.ts` - Add quota-related type definitions

### Removed Files
- `components/BillingPOC.tsx` - POC component no longer needed
- `components/ScanSettings.tsx` - Manual scan UI no longer needed

---

## Chunk 1: Dependencies and Utilities

### Task 1: Add react-native-svg Dependency

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Add react-native-svg to package.json**

```bash
npm install react-native-svg@15.1.0
```

Expected: Dependency added to package.json under "dependencies"

- [ ] **Step 2: Verify installation**

```bash
npm list react-native-svg
```

Expected: Shows react-native-svg@15.1.0 in dependency tree

- [ ] **Step 3: Commit**

```bash
git add package.json package-lock.json
git commit -m "deps: add react-native-svg for pie charts"
```

---

### Task 2: Create Billing Period Utility

**Files:**
- Create: `utils/billingPeriod.ts`
- Create: `__tests__/utils/billingPeriod.test.ts`

- [ ] **Step 1: Write failing test for getCurrentBillingPeriod**

Create file: `__tests__/utils/billingPeriod.test.ts`

```typescript
import { getCurrentBillingPeriod, getQuotaForPeriod } from '../../utils/billingPeriod';

describe('billingPeriod', () => {
  describe('getCurrentBillingPeriod', () => {
    it('should return first and last day of current month', () => {
      const { start, end } = getCurrentBillingPeriod();

      const now = new Date();
      const expectedStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      const expectedEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

      expect(start.getTime()).toBe(expectedStart.getTime());
      expect(end.getTime()).toBe(expectedEnd.getTime());
    });

    it('should handle December correctly (year transition)', () => {
      // Mock current date to December
      jest.useFakeTimers();
      jest.setSystemTime(new Date(2024, 11, 15)); // Dec 15, 2024

      const { start, end } = getCurrentBillingPeriod();

      expect(start.getFullYear()).toBe(2024);
      expect(start.getMonth()).toBe(11); // December (0-indexed)
      expect(start.getDate()).toBe(1);

      expect(end.getFullYear()).toBe(2024);
      expect(end.getMonth()).toBe(11); // December
      expect(end.getDate()).toBe(31);

      jest.useRealTimers();
    });
  });

  describe('getQuotaForPeriod', () => {
    it('should return 2000 minutes for MVP', () => {
      const quota = getQuotaForPeriod();
      expect(quota).toBe(2000);
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- billingPeriod.test.ts`

Expected: FAIL with "Cannot find module '../../utils/billingPeriod'"

- [ ] **Step 3: Create minimal implementation**

Create file: `utils/billingPeriod.ts`

```typescript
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- billingPeriod.test.ts`

Expected: PASS (all 3 tests passing)

- [ ] **Step 5: Commit**

```bash
git add utils/billingPeriod.ts __tests__/utils/billingPeriod.test.ts
git commit -m "feat: add billing period utility with hardcoded values"
```

---

## Chunk 2: Pie Chart Component

### Task 3: Create PieChart Component

**Files:**
- Create: `components/PieChart.tsx`
- Create: `__tests__/components/PieChart.test.tsx`

- [ ] **Step 1: Write failing test for PieChart**

Create file: `__tests__/components/PieChart.test.tsx`

```typescript
import React from 'react';
import { render } from '@testing-library/react-native';
import PieChart from '../../components/PieChart';

describe('PieChart', () => {
  const mockData = [
    { label: 'Used', value: 1500, color: '#f85149' },
    { label: 'Remaining', value: 500, color: '#238636' }
  ];

  it('should render pie chart with correct number of slices', () => {
    const { getByTestId } = render(<PieChart data={mockData} />);

    const chart = getByTestId('pie-chart');
    expect(chart).toBeTruthy();
  });

  it('should render legend with labels and percentages', () => {
    const { getByText } = render(<PieChart data={mockData} />);

    // 1500 / 2000 = 75%
    expect(getByText('Used: 1500 (75.0%)')).toBeTruthy();
    // 500 / 2000 = 25%
    expect(getByText('Remaining: 500 (25.0%)')).toBeTruthy();
  });

  it('should handle empty data gracefully', () => {
    const { getByText } = render(<PieChart data={[]} />);
    expect(getByText('No data')).toBeTruthy();
  });

  it('should use custom size when provided', () => {
    const { getByTestId } = render(<PieChart data={mockData} size={300} />);
    const chart = getByTestId('pie-chart');
    expect(chart).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- PieChart.test.tsx`

Expected: FAIL with "Cannot find module '../../components/PieChart'"

- [ ] **Step 3: Create minimal implementation**

Create file: `components/PieChart.tsx`

```typescript
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, G } from 'react-native-svg';

export interface ChartSlice {
  label: string;
  value: number;
  color: string;
}

interface PieChartProps {
  data: ChartSlice[];
  size?: number;
}

/**
 * Reusable SVG pie chart component.
 * Renders slices and legend with percentages.
 */
export default function PieChart({ data, size = 200 }: PieChartProps) {
  if (data.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.noData}>No data</Text>
      </View>
    );
  }

  const total = data.reduce((sum, slice) => sum + slice.value, 0);
  const radius = size / 2;
  const center = size / 2;

  // Calculate pie slices
  let currentAngle = -90; // Start at top (12 o'clock)
  const slices = data.map((slice) => {
    const percentage = (slice.value / total) * 100;
    const sliceAngle = (slice.value / total) * 360;

    // Ensure minimum 5 degree angle for visibility
    const displayAngle = Math.max(sliceAngle, 5);

    const startAngle = currentAngle * (Math.PI / 180);
    const endAngle = (currentAngle + displayAngle) * (Math.PI / 180);

    const x1 = center + radius * Math.cos(startAngle);
    const y1 = center + radius * Math.sin(startAngle);
    const x2 = center + radius * Math.cos(endAngle);
    const y2 = center + radius * Math.sin(endAngle);

    const largeArcFlag = displayAngle > 180 ? 1 : 0;

    const pathData = [
      `M ${center} ${center}`,
      `L ${x1} ${y1}`,
      `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
      'Z'
    ].join(' ');

    currentAngle += sliceAngle;

    return {
      pathData,
      color: slice.color,
      label: slice.label,
      value: slice.value,
      percentage: percentage.toFixed(1)
    };
  });

  return (
    <View style={styles.container}>
      <Svg width={size} height={size} testID="pie-chart">
        <G>
          {slices.map((slice, index) => (
            <Path
              key={index}
              d={slice.pathData}
              fill={slice.color}
            />
          ))}
        </G>
      </Svg>

      <View style={styles.legend}>
        {slices.map((slice, index) => (
          <View key={index} style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: slice.color }]} />
            <Text style={styles.legendText}>
              {slice.label}: {slice.value} ({slice.percentage}%)
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 16
  },
  noData: {
    color: '#8b949e',
    fontSize: 14
  },
  legend: {
    marginTop: 16,
    width: '100%'
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 3,
    marginRight: 8
  },
  legendText: {
    color: '#c9d1d9',
    fontSize: 14
  }
});
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- PieChart.test.tsx`

Expected: PASS (all 4 tests passing)

- [ ] **Step 5: Commit**

```bash
git add components/PieChart.tsx __tests__/components/PieChart.test.tsx
git commit -m "feat: add reusable PieChart component with SVG rendering"
```

---

## Chunk 3: GitHub Service Modifications

### Task 4: Add Quota Calculation to GitHub Service

**Files:**
- Modify: `services/githubService.ts`
- Modify: `types/github.ts`
- Modify: `__tests__/services/githubService.test.ts`

- [ ] **Step 1: Add quota types to types/github.ts**

Add to `types/github.ts`:

```typescript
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
```

- [ ] **Step 2: Write failing test for fetchCurrentUser**

Add to `__tests__/services/githubService.test.ts`:

```typescript
import { fetchCurrentUser, fetchPersonalRepos, calculateQuotaUsage } from '../services/githubService';

describe('fetchCurrentUser', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  it('should fetch current user info', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({
        login: 'testuser',
        id: 123,
        type: 'User'
      })
    });

    const user = await fetchCurrentUser('token123');

    expect(user.login).toBe('testuser');
    expect(user.type).toBe('User');
  });

  it('should throw on 401', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 401
    });

    await expect(fetchCurrentUser('token123')).rejects.toThrow('Unauthorized');
  });
});

describe('fetchPersonalRepos', () => {
  it('should filter to only personal repos', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => [
        { id: 1, full_name: 'user/repo1', owner: { login: 'user', type: 'User' } },
        { id: 2, full_name: 'org/repo2', owner: { login: 'org', type: 'Organization' } },
        { id: 3, full_name: 'user/repo3', owner: { login: 'user', type: 'User' } },
        { id: 4, full_name: 'other/repo4', owner: { login: 'other', type: 'User' } }
      ]
    });

    const repos = await fetchPersonalRepos('token123', 'user');

    expect(repos).toHaveLength(2);
    expect(repos[0].full_name).toBe('user/repo1');
    expect(repos[1].full_name).toBe('user/repo3');
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npm test -- githubService.test.ts`

Expected: FAIL with "fetchCurrentUser is not defined"

- [ ] **Step 4: Implement fetchCurrentUser and fetchPersonalRepos**

Add to `services/githubService.ts` (note: GITHUB_API_BASE already exists at top of file):

```typescript
import { GitHubUser } from '../types/github';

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

  const allRepos = await response.json();

  // Filter to only personal repos
  return allRepos.filter((repo: GitHubRepo) =>
    repo.owner.login === currentUserLogin && repo.owner.type === 'User'
  );
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- githubService.test.ts`

Expected: PASS (new tests passing)

- [ ] **Step 6: Write failing test for quota calculation**

Add to `__tests__/services/githubService.test.ts`:

```typescript
describe('calculateQuotaUsage', () => {
  it('should calculate total usage and breakdown', () => {
    const repos = [
      { repoFullName: 'user/app', totalMinutes: 800, workflows: [] },
      { repoFullName: 'user/api', totalMinutes: 450, workflows: [] },
      { repoFullName: 'user/scripts', totalMinutes: 120, workflows: [] },
      { repoFullName: 'user/small1', totalMinutes: 30, workflows: [] },
      { repoFullName: 'user/small2', totalMinutes: 25, workflows: [] },
      { repoFullName: 'user/small3', totalMinutes: 25, workflows: [] }
    ];

    const billingPeriod = {
      start: new Date(2024, 11, 1),
      end: new Date(2024, 11, 31)
    };

    const quotaUsage = calculateQuotaUsage(repos, billingPeriod, 2000);

    expect(quotaUsage.totalQuota).toBe(2000);
    expect(quotaUsage.usedMinutes).toBe(1450);
    expect(quotaUsage.remainingMinutes).toBe(550);
    expect(quotaUsage.percentageUsed).toBeCloseTo(72.5);

    // Repos >5% should be individual slices
    const individualRepos = quotaUsage.repoBreakdown.filter(r => r.repoFullName !== 'Other');
    expect(individualRepos).toHaveLength(3); // app (55%), api (31%), scripts (8%)

    // Repos <=5% should be grouped as "Other"
    const otherSlice = quotaUsage.repoBreakdown.find(r => r.repoFullName === 'Other');
    expect(otherSlice).toBeTruthy();
    expect(otherSlice!.minutes).toBe(80); // 30 + 25 + 25
  });

  it('should handle case where all repos are below threshold', () => {
    const repos = [
      { repoFullName: 'user/tiny1', totalMinutes: 10, workflows: [] },
      { repoFullName: 'user/tiny2', totalMinutes: 10, workflows: [] }
    ];

    const quotaUsage = calculateQuotaUsage(repos, {
      start: new Date(2024, 11, 1),
      end: new Date(2024, 11, 31)
    }, 2000);

    // Should still show "Other" even if all below threshold
    expect(quotaUsage.repoBreakdown).toHaveLength(1);
    expect(quotaUsage.repoBreakdown[0].repoFullName).toBe('Other');
    expect(quotaUsage.repoBreakdown[0].minutes).toBe(20);
  });

  it('should handle empty repos', () => {
    const quotaUsage = calculateQuotaUsage([], {
      start: new Date(2024, 11, 1),
      end: new Date(2024, 11, 31)
    }, 2000);

    expect(quotaUsage.usedMinutes).toBe(0);
    expect(quotaUsage.remainingMinutes).toBe(2000);
    expect(quotaUsage.repoBreakdown).toHaveLength(0);
  });
});
```

- [ ] **Step 7: Run test to verify it fails**

Run: `npm test -- githubService.test.ts`

Expected: FAIL with "calculateQuotaUsage is not defined"

- [ ] **Step 8: Implement calculateQuotaUsage**

Add to `services/githubService.ts` (note: RepoMinutes type already exists in types/github.ts):

```typescript
import { QuotaUsage, RepoUsage } from '../types/github';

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
 * Calculate quota usage from repo minutes.
 * Groups repos using <=5% of total into "Other" slice.
 */
export function calculateQuotaUsage(
  repos: RepoMinutes[],
  billingPeriod: { start: Date; end: Date },
  totalQuota: number
): QuotaUsage {
  const usedMinutes = repos.reduce((sum, repo) => sum + repo.totalMinutes, 0);
  const remainingMinutes = totalQuota - usedMinutes;
  const percentageUsed = totalQuota > 0 ? (usedMinutes / totalQuota) * 100 : 0;

  // Calculate repo breakdown with grouping
  const repoBreakdown: RepoUsage[] = [];
  const otherRepos: RepoMinutes[] = [];

  repos.forEach((repo, index) => {
    const percentageOfUsed = usedMinutes > 0 ? (repo.totalMinutes / usedMinutes) * 100 : 0;

    if (percentageOfUsed > THRESHOLD_PERCENTAGE) {
      repoBreakdown.push({
        repoFullName: repo.repoFullName,
        minutes: repo.totalMinutes,
        percentageOfUsed,
        color: REPO_COLORS[index % REPO_COLORS.length]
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
```

- [ ] **Step 9: Run test to verify it passes**

Run: `npm test -- githubService.test.ts`

Expected: PASS (all quota tests passing)

- [ ] **Step 10: Export aggregateRunMinutes**

In `services/githubService.ts` at line 76, change:
```typescript
function aggregateRunMinutes(runs: WorkflowRun[]): Map<string, number> {
```
To:
```typescript
export function aggregateRunMinutes(runs: WorkflowRun[]): Map<string, number> {
```

- [ ] **Step 11: Commit**

```bash
git add services/githubService.ts types/github.ts __tests__/services/githubService.test.ts
git commit -m "feat: add personal repo filtering and quota calculation"
```

---

## Chunk 4: Dashboard Component and Integration

### Task 5: Create QuotaDashboard Component

**Files:**
- Create: `components/QuotaDashboard.tsx`
- Create: `__tests__/components/QuotaDashboard.test.tsx`

- [ ] **Step 1: Write failing test for QuotaDashboard**

Create file: `__tests__/components/QuotaDashboard.test.tsx`

```typescript
import React from 'react';
import { render } from '@testing-library/react-native';
import QuotaDashboard from '../../components/QuotaDashboard';

describe('QuotaDashboard', () => {
  const mockQuotaUsage = {
    totalQuota: 2000,
    usedMinutes: 1450,
    remainingMinutes: 550,
    percentageUsed: 72.5,
    billingPeriod: {
      start: new Date(2024, 11, 1),
      end: new Date(2024, 11, 31)
    },
    repoBreakdown: [
      { repoFullName: 'user/app', minutes: 800, percentageOfUsed: 55, color: '#58a6ff' },
      { repoFullName: 'user/api', minutes: 450, percentageOfUsed: 31, color: '#bc8cff' },
      { repoFullName: 'Other', minutes: 200, percentageOfUsed: 14, color: '#8b949e' }
    ]
  };

  it('should display quota summary text', () => {
    const { getByText } = render(<QuotaDashboard quotaUsage={mockQuotaUsage} />);

    expect(getByText(/1450 \/ 2000 minutes/)).toBeTruthy();
    expect(getByText(/72.5%/)).toBeTruthy();
  });

  it('should display billing period', () => {
    const { getByText } = render(<QuotaDashboard quotaUsage={mockQuotaUsage} />);

    expect(getByText(/Dec 1 - Dec 31, 2024/)).toBeTruthy();
  });

  it('should render both pie charts', () => {
    const { getAllByTestId } = render(<QuotaDashboard quotaUsage={mockQuotaUsage} />);

    const charts = getAllByTestId('pie-chart');
    expect(charts).toHaveLength(2); // Quota pie + Repo breakdown pie
  });

  it('should handle zero usage', () => {
    const zeroUsage = {
      ...mockQuotaUsage,
      usedMinutes: 0,
      remainingMinutes: 2000,
      percentageUsed: 0,
      repoBreakdown: []
    };

    const { getByText } = render(<QuotaDashboard quotaUsage={zeroUsage} />);

    expect(getByText(/0 \/ 2000 minutes/)).toBeTruthy();
    expect(getByText(/No Actions usage/)).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- QuotaDashboard.test.tsx`

Expected: FAIL with "Cannot find module '../../components/QuotaDashboard'"

- [ ] **Step 3: Create minimal implementation**

Create file: `components/QuotaDashboard.tsx`

```typescript
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import PieChart, { ChartSlice } from './PieChart';
import { QuotaUsage } from '../types/github';

interface QuotaDashboardProps {
  quotaUsage: QuotaUsage;
}

/**
 * Quota visualization dashboard with two pie charts:
 * 1. Quota usage (used vs remaining)
 * 2. Repo breakdown (which repos consume budget)
 */
export default function QuotaDashboard({ quotaUsage }: QuotaDashboardProps) {
  const {
    totalQuota,
    usedMinutes,
    remainingMinutes,
    percentageUsed,
    billingPeriod,
    repoBreakdown
  } = quotaUsage;

  // Prepare quota pie chart data
  const quotaPieData: ChartSlice[] = [
    {
      label: 'Used',
      value: usedMinutes,
      color: '#f85149' // Red
    },
    {
      label: 'Remaining',
      value: remainingMinutes,
      color: '#238636' // Green
    }
  ];

  // Prepare repo breakdown pie chart data
  const repoBreakdownPieData: ChartSlice[] = repoBreakdown.map(repo => ({
    label: repo.repoFullName,
    value: repo.minutes,
    color: repo.color
  }));

  // Format billing period
  const formatDate = (date: Date) => {
    const month = date.toLocaleString('en-US', { month: 'short' });
    const day = date.getDate();
    return `${month} ${day}`;
  };

  const periodText = `${formatDate(billingPeriod.start)} - ${formatDate(billingPeriod.end)}, ${billingPeriod.start.getFullYear()}`;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Quota Dashboard</Text>

      <View style={styles.chartsContainer}>
        <View style={styles.chartSection}>
          <Text style={styles.chartTitle}>Quota Usage</Text>
          <PieChart data={quotaPieData} size={180} />
        </View>

        {repoBreakdownPieData.length > 0 ? (
          <View style={styles.chartSection}>
            <Text style={styles.chartTitle}>Repo Breakdown</Text>
            <PieChart data={repoBreakdownPieData} size={180} />
          </View>
        ) : (
          <View style={styles.chartSection}>
            <Text style={styles.chartTitle}>Repo Breakdown</Text>
            <Text style={styles.noUsage}>No Actions usage this billing period</Text>
          </View>
        )}
      </View>

      <View style={styles.summary}>
        <Text style={styles.summaryText}>
          {usedMinutes} / {totalQuota} minutes used ({percentageUsed.toFixed(1)}%)
        </Text>
        <Text style={styles.periodText}>
          Billing Period: {periodText}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#161b22',
    margin: 16,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#30363d'
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 16
  },
  chartsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around'
  },
  chartSection: {
    minWidth: 200,
    marginBottom: 16
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#c9d1d9',
    marginBottom: 8,
    textAlign: 'center'
  },
  noUsage: {
    color: '#8b949e',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 60
  },
  summary: {
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#30363d'
  },
  summaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 4
  },
  periodText: {
    fontSize: 14,
    color: '#8b949e',
    textAlign: 'center'
  }
});
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- QuotaDashboard.test.tsx`

Expected: PASS (all 4 tests passing)

- [ ] **Step 5: Commit**

```bash
git add components/QuotaDashboard.tsx __tests__/components/QuotaDashboard.test.tsx
git commit -m "feat: add QuotaDashboard component with two pie charts"
```

---

### Task 6: Modify app/index.tsx for Auto-Scan

**Files:**
- Modify: `app/index.tsx`

- [ ] **Step 1: Update app state and imports**

In `app/index.tsx`, modify imports and state:

```typescript
// Add imports (note: fetchWorkflowRuns already exists in githubService)
import QuotaDashboard from '../components/QuotaDashboard';
import { fetchCurrentUser, fetchPersonalRepos, calculateQuotaUsage, fetchWorkflowRuns } from '../services/githubService';
import { getCurrentBillingPeriod, getQuotaForPeriod } from '../utils/billingPeriod';
import { QuotaUsage, RepoMinutes, WorkflowMinutes } from '../types/github';

// Update AppState type (remove 'scanning' since we auto-scan)
type AppState = 'loading' | 'unauthenticated' | 'authenticated' | 'loading_quota' | 'results';

// Add state for quota
const [quotaUsage, setQuotaUsage] = useState<QuotaUsage | null>(null);
```

- [ ] **Step 2: Replace handleLoginSuccess to trigger auto-scan**

Replace `handleLoginSuccess` function (note: aggregateRunMinutes now exported from githubService):

```typescript
async function handleLoginSuccess(newToken: string) {
  await storeToken(newToken);
  setToken(newToken);
  setState('loading_quota');

  // Auto-scan quota on login
  try {
    // Fetch current user
    const user = await fetchCurrentUser(newToken);

    // Fetch personal repos
    const personalRepos = await fetchPersonalRepos(newToken, user.login);

    // Get billing period
    const billingPeriod = getCurrentBillingPeriod();

    // Scan workflow runs for each personal repo
    const collectedRepos: RepoMinutes[] = [];
    const scanErrors: string[] = [];

    for (const repo of personalRepos) {
      try {
        const runs = await fetchWorkflowRuns(newToken, repo.full_name, 100);

        // Filter runs to billing period
        const periodRuns = runs.filter(run => {
          const runDate = new Date(run.run_started_at);
          return runDate >= billingPeriod.start && runDate <= billingPeriod.end;
        });

        if (periodRuns.length > 0) {
          const workflowMap = aggregateRunMinutes(periodRuns);
          const workflows: WorkflowMinutes[] = Array.from(workflowMap.entries()).map(([name, minutes]) => ({
            workflowName: name,
            minutes,
            runCount: periodRuns.filter(r => r.name === name).length
          }));

          const totalMinutes = workflows.reduce((sum, w) => sum + w.minutes, 0);

          collectedRepos.push({
            repoFullName: repo.full_name,
            repoOwner: repo.owner.login,
            totalMinutes,
            workflows: workflows.sort((a, b) => b.minutes - a.minutes).slice(0, 10)
          });
        }
      } catch (error) {
        // Skip failed repos, continue with others
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        scanErrors.push(`${repo.full_name}: ${errorMsg}`);
        console.warn(`Failed to scan ${repo.full_name}:`, error);
      }
    }

    // Calculate quota usage
    const quota = getQuotaForPeriod();
    const usage = calculateQuotaUsage(collectedRepos, billingPeriod, quota);
    setQuotaUsage(usage);

    // Set repos for existing tables
    setRepos(collectedRepos.sort((a, b) => b.totalMinutes - a.totalMinutes).slice(0, 20));

    // Set errors if any
    setErrors(scanErrors);

    setState('results');
  } catch (error) {
    alert(`Failed to load quota: ${error instanceof Error ? error.message : 'Unknown error'}`);
    setState('authenticated');
  }
}
```

- [ ] **Step 3: Update render logic**

Replace the return statement to show quota dashboard:

```typescript
if (state === 'loading_quota') {
  return (
    <View style={styles.center}>
      <Text style={styles.text}>Loading quota usage...</Text>
    </View>
  );
}

// In authenticated state, remove ScanSettings component
// In results state, add QuotaDashboard at top

return (
  <ScrollView style={styles.container}>
    <View style={styles.header}>
      <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </View>

    {/* Remove BillingPOC component */}
    {/* Remove ScanSettings component */}

    {state === 'results' && quotaUsage && (
      <QuotaDashboard quotaUsage={quotaUsage} />
    )}

    {state === 'results' && (
      <>
        <RepoResults repos={repos} />
        <WorkflowResults repos={repos} />

        {errors.length > 0 && (
          <View style={styles.errors}>
            <Text style={styles.errorsTitle}>Errors ({errors.length}):</Text>
            {errors.slice(0, 5).map((error, i) => (
              <Text key={i} style={styles.errorText}>{error}</Text>
            ))}
          </View>
        )}

        <TouchableOpacity style={styles.scanAgainButton} onPress={handleLogout}>
          <Text style={styles.scanAgainText}>Logout to Refresh</Text>
        </TouchableOpacity>
      </>
    )}
  </ScrollView>
);
```

- [ ] **Step 4: Test manually on web**

Terminal 1:
```bash
npm run proxy
```

Terminal 2:
```bash
npm run web
```

Manual Test Checklist:
1. Click "Login with GitHub" → Device Flow modal appears
2. Copy code, authorize on GitHub
3. After auth, verify state transitions to "Loading quota usage..." (loading spinner visible)
4. After loading, verify QuotaDashboard appears with:
   - Title "Quota Dashboard"
   - Two pie charts side by side (or stacked on mobile)
   - Left chart: "Quota Usage" with red/green slices
   - Right chart: "Repo Breakdown" with colored slices
   - Summary text below charts: "X / 2000 minutes used (Y%)"
   - Billing period: Shows current month (e.g., "Dec 1 - Dec 31, 2024")
5. Scroll down, verify existing RepoResults and WorkflowResults tables still visible
6. If any repo scan errors, verify error section appears below tables

Success Criteria:
- All 6 checks above pass
- No console errors
- Charts render with correct data (percentages add to 100%)
- Logout button works

- [ ] **Step 5: Commit**

```bash
git add app/index.tsx
git commit -m "feat: auto-scan personal repos on login, show quota dashboard"
```

---

### Task 7: Clean Up POC Components

**Files:**
- Remove: `components/BillingPOC.tsx`
- Remove: `components/ScanSettings.tsx`
- Remove: `scripts/test-billing-api.ts`

- [ ] **Step 1: Remove POC files**

```bash
git rm components/BillingPOC.tsx
git rm components/ScanSettings.tsx
git rm scripts/test-billing-api.ts
git rm -r scripts  # Remove scripts directory if now empty
```

- [ ] **Step 2: Verify app still works**

Run: `npm run web`

Expected: App works without BillingPOC or ScanSettings

- [ ] **Step 3: Commit**

```bash
git commit -m "cleanup: remove POC and manual scan components"
```

---

## Testing and Verification

### Task 8: Integration Testing

**Files:**
- Test existing code

- [ ] **Step 1: Run all tests**

```bash
npm test
```

Expected: All tests pass (unit tests for billingPeriod, PieChart, QuotaDashboard, githubService)

- [ ] **Step 2: Test on web platform**

Terminal 1:
```bash
npm run proxy
```

Terminal 2:
```bash
npm run web
```

Test flow:
1. Login via Device Flow
2. Verify quota dashboard appears with two pie charts
3. Verify summary text shows correct percentages
4. Verify billing period displays current month
5. Verify repo/workflow tables below dashboard

- [ ] **Step 3: Test on native platform (optional)**

```bash
npx expo run:ios
# or
npx expo run:android
```

Expected: Same behavior as web, but no proxy needed

- [ ] **Step 4: Test edge cases**

**Edge Case 1: User with no personal repos**

Setup:
1. Use a GitHub account with only org repos (or no repos)
2. Login to app

Expected:
- QuotaDashboard shows: "0 / 2000 minutes used (0.0%)"
- Repo Breakdown chart shows: "No Actions usage this billing period"
- No repo/workflow tables below
- No errors

Pass: ✓ / ✗

**Edge Case 2: Personal repos with no workflow runs in billing period**

Setup:
1. Use GitHub account with personal repos that haven't run Actions this month
2. Login to app

Expected:
- QuotaDashboard shows: "0 / 2000 minutes used (0.0%)"
- Quota pie shows 100% remaining (green)
- Repo Breakdown shows: "No Actions usage this billing period"
- Repo/workflow tables show empty or "No data"

Pass: ✓ / ✗

**Edge Case 3: Network error during scan**

Setup:
1. Login to app
2. While loading, stop proxy server (simulate network failure)

Expected:
- Error alert appears: "Failed to load quota: [error message]"
- App returns to 'authenticated' state (not stuck in loading)
- User can retry by logging out and back in

Pass: ✓ / ✗

All edge cases must pass for test to be complete.

- [ ] **Step 5: Update README if needed**

If any setup steps changed, update `README.md`.

Expected: Documentation reflects auto-scan behavior

- [ ] **Step 6: Final commit**

```bash
git add README.md  # if modified
git commit -m "docs: update README for auto-scan quota feature"
```

---

## Summary

**What was implemented:**
1. Billing period utility (hardcoded to current month, 2000 min quota)
2. Reusable PieChart component with SVG rendering
3. Personal repo filtering (only repos owned by user)
4. Quota calculation with 5% threshold grouping
5. QuotaDashboard component (two pie charts + summary)
6. Auto-scan on login (removed manual scan button)
7. Removed POC components

**Files created:** 6 new files
**Files modified:** 4 existing files
**Files removed:** 3 POC files
**Tests added:** 3 test files with comprehensive coverage

**Ready for:** Production use with MVP hardcoded values. Future work: Make quota/billing period configurable, add org support, add refresh button.
