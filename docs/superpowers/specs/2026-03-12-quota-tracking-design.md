# GitHub Actions Quota Tracking Design

## Overview

Add quota tracking and visualization to the GitHub Actions Monitor app. Users can quickly see how much of their Actions minutes quota remains in the current billing period and which personal repositories consume their budget.

## Goals

1. **Instant visibility**: Show quota usage immediately after login
2. **Clear visualization**: Two pie charts showing quota status and repo breakdown
3. **Personal repos only**: Filter to repos that count against user's personal quota
4. **Billing period aware**: Calculate usage for current billing period, not arbitrary 30 days

## Non-Goals (Future Work)

- Organization quota tracking (personal accounts only for MVP)
- Multiple account switching (single user only)
- Configurable quota/billing period (hardcoded for MVP)
- Manual refresh button (logout/login to refresh)
- Billing API integration (not available for personal accounts)

## User Flow

1. User logs in via Device Flow
2. App automatically fetches user info and personal repos
3. App scans workflow runs from billing period start date
4. Two pie charts display:
   - **Quota pie**: Used vs Remaining minutes
   - **Repo breakdown pie**: Which repos consume what portion of budget
5. Below charts: Existing repo/workflow tables (unchanged)

## Architecture

### Modified Files

**`services/githubService.ts`**
- Modify `fetchRepositories()`: Add user login parameter, filter to personal repos only
- Modify `fetchWorkflowRuns()`: Accept optional `sinceDate` parameter for billing period
- Add `calculateQuotaUsage()`: Aggregate minutes across all personal repos

**`app/index.tsx`**
- Remove manual "Start Scan" flow
- Add automatic quota scan on authentication
- New state: `'loading_quota'` (between authenticated and results)
- Remove `ScanSettings` component
- Add `QuotaDashboard` component at top

### New Files

**`components/QuotaDashboard.tsx`**
- Container component for quota visualization
- Props: `{ totalQuota: number, usedMinutes: number, repos: RepoMinutes[], billingPeriod: { start: Date, end: Date } }`
- Displays:
  - Two pie charts side by side (stacked on mobile)
  - Summary text: "X / Y minutes used (Z%)"
  - Billing period: "MMM D - MMM D, YYYY"

**`components/PieChart.tsx`**
- Reusable SVG pie chart component
- Props: `{ data: ChartSlice[], size?: number }`
- ChartSlice: `{ label: string, value: number, color: string }`
- Renders using `react-native-svg`
- Shows legend with labels and percentages
- Minimum slice angle: 5° (keeps small slices visible)

**`utils/billingPeriod.ts`**
- Pure utility functions for billing period calculation
- `getCurrentBillingPeriod(): { start: Date, end: Date }` - Returns 1st to last day of current month
- `getQuotaForPeriod(): number` - Returns 2000 (GitHub free tier default, hardcoded for MVP)

## Data Flow

### On Login Success

1. **Fetch User Info**
   - `GET /user` → extract `user.login`

2. **Fetch Personal Repos**
   - `GET /user/repos?affiliation=owner,collaborator`
   - Filter: `repo.owner.login === user.login && repo.owner.type === 'User'`
   - Result: Only repos personally owned by authenticated user

3. **Calculate Billing Period**
   - `getCurrentBillingPeriod()` → `{ start: Dec 1 2024, end: Dec 31 2024 }`

4. **Scan Workflow Runs**
   - For each personal repo (parallel requests):
     - `GET /repos/{owner}/{repo}/actions/runs?created=>={billingPeriodStart}`
     - Calculate minutes with runner multipliers (Ubuntu ×1, Windows ×2, macOS ×10)
   - Aggregate: Total minutes across all personal repos

5. **Prepare Chart Data**
   - **Quota Pie**: `[{ label: 'Used', value: usedMinutes, color: red }, { label: 'Remaining', value: quota - usedMinutes, color: green }]`
   - **Repo Breakdown Pie**: Group repos by usage
     - Individual slice: Repo uses >5% of total used minutes
     - "Other" slice: All repos using ≤5% grouped together

6. **Display**
   - Render `QuotaDashboard` with both pie charts
   - Below: Existing `RepoResults` and `WorkflowResults` components (unchanged)

## Data Structures

### Quota Usage Calculation

```typescript
interface QuotaUsage {
  totalQuota: number;           // 2000 for MVP
  usedMinutes: number;          // Sum of all personal repo minutes
  remainingMinutes: number;     // totalQuota - usedMinutes
  percentageUsed: number;       // (usedMinutes / totalQuota) * 100
  billingPeriod: {
    start: Date;                // 1st of current month
    end: Date;                  // Last day of current month
  };
  repoBreakdown: RepoUsage[];   // Per-repo usage for pie chart
}

interface RepoUsage {
  repoFullName: string;
  minutes: number;
  percentageOfUsed: number;     // (minutes / usedMinutes) * 100
  color: string;                // Assigned color for pie chart
}
```

### Pie Chart Data

```typescript
interface ChartSlice {
  label: string;      // "my-app: 800 min" or "Used" / "Remaining"
  value: number;      // Minutes
  color: string;      // Hex color
}
```

## MVP Hardcoded Values

| Value | Hardcoded To | Rationale |
|-------|-------------|-----------|
| Quota limit | 2000 minutes | GitHub free tier default |
| Billing period | 1st to last day of current month | GitHub's standard billing cycle |
| Repo breakdown threshold | 5% of used minutes | Balance detail vs clutter |
| Runner multipliers | Ubuntu ×1, Windows ×2, macOS ×10 | GitHub's documented multipliers |

## Repo Filtering Logic

**Include repos where:**
- `repo.owner.login === authenticatedUser.login`
- `repo.owner.type === 'User'`

**Exclude repos where:**
- `repo.owner.type === 'Organization'` (org repos don't count against personal quota)
- `repo.owner.login !== authenticatedUser.login` (collaborator on someone else's repo)

## Pie Chart Specifications

### Quota Pie Chart
- **Purpose**: Show used vs remaining minutes
- **Data**: 2 slices
  - Used: Red (#f85149)
  - Remaining: Green (#238636)
- **Size**: 200×200px
- **Legend**: Below chart
  - "Used: 1450 min (72.5%)"
  - "Remaining: 550 min (27.5%)"

### Repo Breakdown Pie Chart
- **Purpose**: Show which repos consume budget
- **Data**: Variable slices (repos >5% + "Other")
- **Colors**: GitHub palette
  - Blue (#58a6ff)
  - Purple (#bc8cff)
  - Orange (#ffa657)
  - Gray (#8b949e) for "Other"
- **Size**: 200×200px
- **Legend**: Below chart
  - "my-app: 800 min (55%)"
  - "api-service: 450 min (31%)"
  - "scripts: 120 min (8%)"
  - "Other (3 repos): 80 min (6%)"

**Grouping Logic:**
```typescript
// Pseudocode
repos.forEach(repo => {
  const percentageOfUsed = (repo.minutes / totalUsedMinutes) * 100;
  if (percentageOfUsed > 5) {
    individualSlices.push(repo);
  } else {
    otherSlices.push(repo);
  }
});

if (otherSlices.length > 0) {
  const otherTotal = otherSlices.reduce((sum, r) => sum + r.minutes, 0);
  chartData.push({
    label: `Other (${otherSlices.length} repos)`,
    value: otherTotal,
    color: '#8b949e'
  });
}
```

## UI Layout

### Desktop/Tablet (Wide Screens)
```
┌──────────────────────────────────────────┐
│ [Logout]                                 │
├──────────────────────────────────────────┤
│ Quota Dashboard                          │
│ ┌─────────────────┬─────────────────┐   │
│ │  Quota Usage    │ Repo Breakdown  │   │
│ │  [Pie Chart]    │  [Pie Chart]    │   │
│ │  Legend         │  Legend         │   │
│ └─────────────────┴─────────────────┘   │
│ 1450 / 2000 minutes used (72.5%)         │
│ Billing Period: Dec 1 - Dec 31, 2024     │
├──────────────────────────────────────────┤
│ Top Repositories (by minutes)            │
│ [Existing RepoResults component]         │
├──────────────────────────────────────────┤
│ Top Workflows (by minutes)               │
│ [Existing WorkflowResults component]     │
└──────────────────────────────────────────┘
```

### Mobile (Narrow Screens)
```
┌──────────────────────┐
│ [Logout]             │
├──────────────────────┤
│ Quota Dashboard      │
│ ┌──────────────────┐ │
│ │ Quota Usage      │ │
│ │ [Pie Chart]      │ │
│ │ Legend           │ │
│ └──────────────────┘ │
│ ┌──────────────────┐ │
│ │ Repo Breakdown   │ │
│ │ [Pie Chart]      │ │
│ │ Legend           │ │
│ └──────────────────┘ │
│ 1450 / 2000 min      │
│ Dec 1 - Dec 31       │
├──────────────────────┤
│ Top Repositories     │
│ [RepoResults]        │
├──────────────────────┤
│ Top Workflows        │
│ [WorkflowResults]    │
└──────────────────────┘
```

## Styling (GitHub Dark Theme)

**Colors:**
- Background: `#161b22`
- Card background: `#0d1117`
- Border: `#30363d`
- Text primary: `#ffffff`
- Text secondary: `#8b949e`
- Success (remaining): `#238636`
- Danger (used): `#f85149`
- Repo colors: `#58a6ff`, `#bc8cff`, `#ffa657`, `#8b949e`

**Typography:**
- Title: 18px, bold, white
- Summary: 16px, regular, white
- Legend labels: 14px, regular, gray
- Percentage: 12px, regular, gray

## Error Handling

| Scenario | Behavior |
|----------|----------|
| User has no personal repos | Display: "No personal repositories found" |
| No workflow runs in billing period | Display: "No Actions usage this billing period" with 0/2000 quota pie |
| Network error fetching user | Show error message: "Failed to fetch user info" with retry option |
| Network error fetching repos | Show error message: "Failed to fetch repositories" with retry option |
| Network error fetching workflow runs | Skip failed repo, continue with others, show warning count |
| Rate limit exceeded | Show error: "GitHub API rate limit exceeded. Try again later." |

## Loading States

**State: `loading_quota`**
- Display: Full-screen spinner
- Text: "Loading quota usage..."
- Progress: Optional - show "Scanned X of Y repos"

**Progressive Updates:**
- As each repo's workflow runs are fetched, update pie charts in real-time
- User sees charts building up rather than waiting for all data

## Performance Considerations

**Parallel Requests:**
- Fetch workflow runs for all personal repos in parallel (Promise.all)
- Typical user has 5-20 personal repos → reasonable parallel load

**Rate Limiting:**
- GitHub API: 5000 requests/hour (authenticated)
- Typical scan: 1 (user) + 1 (repos list) + N (workflow runs) ≈ 12-22 requests
- Well within limits for single user

**Caching:**
- Not implemented in MVP
- Future: Cache results locally, refresh on demand

## Testing Strategy

**Unit Tests:**
- `billingPeriod.ts`: Verify current month calculation handles edge cases (Dec 31 → Jan 1)
- `githubService.ts`: Test repo filtering logic with mock data
- Quota calculation: Test aggregation with various repo counts and minutes

**Component Tests:**
- `PieChart.tsx`: Renders correct number of slices, legend matches data
- `QuotaDashboard.tsx`: Displays correct summary text and period

**Integration Tests:**
- Full flow: Login → quota scan → charts display
- Error handling: No repos, no runs, network failures

**Manual Testing:**
- Test with real GitHub account
- Verify repo filtering (personal vs org)
- Verify billing period calculation (different months)
- Check mobile/desktop layouts

## Future Enhancements (Out of Scope for MVP)

1. **Configurable Settings**
   - User can set custom quota limit
   - User can set custom billing period start date

2. **Organization Support**
   - Toggle between personal and org quota
   - Fetch org billing via API (if user has access)

3. **Multiple Accounts**
   - Switch between different GitHub accounts
   - Compare usage across accounts

4. **Manual Refresh**
   - "Refresh" button to re-scan without logout
   - Pull-to-refresh gesture on mobile

5. **Historical Data**
   - Track usage over multiple billing periods
   - Line chart showing usage trends

6. **Alerts**
   - Notify when >80% quota used
   - Warn when approaching limit

7. **Export**
   - Download usage report as CSV/PDF
   - Share chart images

## Success Criteria

MVP is successful when:

1. **User can see quota status instantly**: After login, quota pie chart displays within 5 seconds
2. **Personal repos only**: Only repos owned by user are scanned and displayed
3. **Accurate billing period**: Usage calculated from 1st of current month
4. **Clear visualization**: Both pie charts render correctly with readable legends
5. **No regressions**: Existing workflow/repo tables still work
6. **Works on web and native**: Charts render on both platforms using react-native-svg

## Technical Dependencies

**Existing:**
- `react-native-svg` - For cross-platform SVG rendering (needs to be added)

**No new external dependencies required beyond react-native-svg**

## Implementation Order

1. Add `react-native-svg` dependency
2. Create `utils/billingPeriod.ts` with hardcoded values
3. Create `components/PieChart.tsx` (reusable component)
4. Modify `services/githubService.ts` (repo filtering, date range)
5. Create `components/QuotaDashboard.tsx` (composition)
6. Modify `app/index.tsx` (auto-scan flow)
7. Remove `components/ScanSettings.tsx` (no longer needed)
8. Test on web and native platforms
