# GitHub Actions Monitor - Design Specification

**Date:** 2026-03-11
**Status:** Approved
**Type:** New mobile app (Expo/React Native)

## Overview

A minimal Expo (React Native) app that helps users identify their biggest GitHub Actions minutes spenders at the workflow level. Users authenticate via GitHub OAuth, configure scan parameters, and view ranked lists of top repositories and workflows by billable minutes (with runner multipliers applied).

## Goals

- Provide immediate visibility into GitHub Actions cost drivers
- Support up to 30 repositories and configurable workflow run limits
- Apply runner multipliers (Ubuntu ×1, Windows ×2, macOS ×10)
- Handle rate limits gracefully by showing partial results
- Store authentication securely between sessions
- Maintain a minimal, single-screen flow with progressive feedback

## Non-Goals (MVP Scope)

- No backend services or databases
- No multi-screen navigation (beyond OAuth redirect)
- No data export or sharing features
- No historical tracking or trends
- No external UI component libraries
- No E2E automated testing

## Architecture

### Approach: Single-Screen Progressive Loading

**Structure:** One main screen that transitions through states (unauthenticated → authenticated → scanning → results). Authentication happens via GitHub OAuth using expo-auth-session. Token is stored securely using expo-secure-store for persistence across sessions.

**Data flow:** Start fetching immediately on scan submit, update UI progressively as each repo completes. Results render incrementally (top repos and top workflows update live as data streams in).

**State management:** Simple React hooks (useState/useReducer) in the main screen component, with the GitHub service returning async iterables that yield progress updates.

**Rationale:** Progressive loading provides immediate feedback for long-running API operations (30+ repos × 100+ runs each). Users can spot issues early, and watching the list build is more engaging than a spinner. Single-screen approach keeps code straightforward and matches the "minimal" requirement.

### Project Structure

```
github-action-monitor/
├── app/
│   ├── _layout.tsx              # Root layout, dark theme setup
│   └── index.tsx                # Main screen (auth + scanning + results states)
├── services/
│   ├── githubService.ts         # All GitHub API logic
│   └── authService.ts           # OAuth flow + token storage with SecureStore
├── types/
│   └── github.ts                # TypeScript types for API responses
├── components/
│   ├── LoginButton.tsx          # GitHub OAuth login button
│   ├── ScanSettings.tsx         # Org filter + scan limit config
│   ├── ProgressIndicator.tsx   # "Scanning repo 4/30..." display
│   ├── RepoResults.tsx          # Top repos ranked list
│   └── WorkflowResults.tsx      # Top workflows by repo list
├── utils/
│   └── runnerMultipliers.ts    # Calculate costs with multipliers
├── app.json                     # Expo config (includes OAuth redirect scheme)
├── package.json
└── tsconfig.json
```

### Key Architectural Decisions

- **expo-router** for file-based routing (single screen for MVP, easy to expand)
- **authService.ts** handles OAuth with expo-auth-session and SecureStore for token persistence
- **githubService.ts** uses async generator pattern to yield progress as repos/workflows are scanned
- **Dark theme** configured globally in _layout.tsx
- **OAuth redirect scheme** registered in app.json (e.g., `githubmonitor://`)
- **Multiplier logic** isolated in utils for easy rate updates

### OAuth Setup Requirements

Users must create a GitHub OAuth app:
1. Go to https://github.com/settings/developers
2. Create new OAuth app
3. Set callback URL: `exp://[your-ip]:8081` (dev) or `githubmonitor://` (production)
4. Copy Client ID → add to app config (environment variable)
5. Register custom scheme in app.json for production builds

## Data Flow & API Interaction

### Authentication Flow

1. App launches → check SecureStore for existing token
2. If no token: show LoginButton
3. User taps LoginButton → authService starts OAuth flow via expo-auth-session
4. Redirect to GitHub → user authorizes (with `repo` and `actions:read` scopes) → redirect back to app
5. Extract token from callback → store in SecureStore → update UI state to authenticated

### Scanning Flow

1. User configures settings (optional: org filter, run limit) and taps "Start Scan"
2. `githubService.scanRepositories()` is an async generator that yields progress updates:
   - Fetch repos (up to 30, sorted by most recently pushed)
   - For each repo:
     - Yield progress event: `{ type: 'progress', current: i, total: repos.length, repo: name }`
     - Fetch workflow runs (up to configured limit, within last 30 days)
     - Calculate weighted minutes using runner multipliers
     - Yield completion event: `{ type: 'repo_complete', repo, minutes }`
   - Yield final event: `{ type: 'done' }`
3. Main screen consumes generator, updating state on each yield
4. On error/rate limit: stop iteration, show results collected so far

### Results Aggregation

- Maintain running totals as repos complete (incremental updates to UI)
- **Top Repos:** Sort by total minutes (repo-level aggregation)
- **Top Workflows:** Group by repo, sort workflows within each repo by minutes
- Display top 20 repos and top 10 workflows per repo

### Org/User Filtering

- After fetching repos, detect unique owners from the dataset
- If multiple owners detected: show dropdown/picker to filter results by org/user
- Default to "All" (no filter)
- Filtering is client-side (all data already fetched, just filter display)

### API Constraints

- **Repo limit:** 30 most recently pushed repos (configurable in future)
- **Run limit:** Default 100 runs per repo, configurable (1-1000)
- **Date range:** Last 30 days from current date
- **Rate limiting:** Stop gracefully on 403, show partial results

## Component Design & UI States

### Main Screen State Machine

```
┌─────────────────┐
│ UNAUTHENTICATED │ → Shows LoginButton
└────────┬────────┘
         │ (login success)
         ↓
┌─────────────────┐
│ AUTHENTICATED   │ → Shows ScanSettings + "Start Scan" button
└────────┬────────┘
         │ (user taps scan)
         ↓
┌─────────────────┐
│ SCANNING        │ → Shows ProgressIndicator + partial results (updating live)
└────────┬────────┘
         │ (scan completes/errors)
         ↓
┌─────────────────┐
│ RESULTS         │ → Shows RepoResults + WorkflowResults + "Scan Again" button
└─────────────────┘
```

### Component Breakdown

**LoginButton.tsx**
- Single button: "Login with GitHub"
- Handles OAuth flow via authService
- Shows loading spinner during redirect
- Displays auth errors (user denied, network failure)

**ScanSettings.tsx**
- Run limit input (default: 100, min: 1, max: 1000)
- Org filter dropdown (only shown if multiple orgs detected after first scan)
- "Start Scan" button (disabled during scan)

**ProgressIndicator.tsx**
- Text: "Scanning repo 4/30: owner/repo-name"
- Progress bar (visual: current/total repos)
- "Cancel" button (stops generator iteration)

**RepoResults.tsx**
- Header: "Top Repositories"
- Sorted list of repos by total weighted minutes
- Each item: repo name, horizontal bar (scaled proportionally), formatted minute count (e.g., "1,234 min")
- Bars colored by intensity (gradient from blue to red based on relative cost)

**WorkflowResults.tsx**
- Header: "Top Workflows by Repository"
- Grouped by repo
- Each repo section: repo name, then nested list of workflows
- Each workflow: name, horizontal bar, formatted minute count
- Same color scheme as RepoResults

### Styling Approach

- **Dark theme:** Black background (#000), white text, gray accents (#333 for cards, #555 for borders)
- **StyleSheet.create()** for all styles (no inline styles)
- **Consistent spacing:** 16px padding, 8px margins, 4px border-radius
- **Typography:** 18px headers (bold), 14px body, 12px labels/captions
- **No external UI libraries** - React Native built-ins only (View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator)

## Error Handling & Edge Cases

### Authentication Errors

- **OAuth failure (user denied):** Show "GitHub login cancelled" with retry button
- **Network error during OAuth:** Show "Network error. Please try again."
- **Invalid/expired token on launch:** Clear SecureStore, return to login screen

### API Errors During Scan

- **Rate limit hit (403):** Stop scanning, show "GitHub rate limit reached. Showing results from X/Y repos."
- **401 Unauthorized:** Token expired/revoked → clear token, return to login
- **Network timeout:** Retry current repo once; if fails again, skip to next repo
- **404 on workflow runs:** Skip that repo (might be empty/archived)
- **Always show collected results** regardless of how scan ended (partial data is useful)

### Empty/No Data Cases

- **Zero repos accessible:** "No repositories found. Check token permissions."
- **Zero workflow runs in 30 days:** "No workflow runs found in the last 30 days."
- **All repos failed to fetch:** "Unable to fetch any repository data. Check your connection."

### Edge Cases

- **Org filter with no matches:** Show "No repositories found for selected org"
- **Very large repos (>1000 runs):** Respect run limit, paginate API calls if needed
- **Multiple owners detected:** Default to "All" in dropdown, allow filtering
- **Cancel during scan:** Stop immediately, show partial results, allow restart
- **Malformed API responses:** Validate required fields, skip invalid entries, log warnings

### Data Validation

- Run limit must be positive integer (1-1000)
- Token must not be empty before OAuth starts
- Workflow run responses must have required fields: `name`, `run_started_at`, `updated_at`, `labels`

## Runner Multipliers & Data Calculations

### Multiplier Logic

```typescript
const MULTIPLIERS = {
  ubuntu: 1,
  windows: 2,
  macos: 10,
  default: 1  // fallback for unknown runners
};

function detectRunnerType(labels: string[]): 'ubuntu' | 'windows' | 'macos' {
  // labels might be: ["ubuntu-latest"], ["windows-2022"], ["macos-13"]
  const labelStr = labels.join(',').toLowerCase();
  if (labelStr.includes('ubuntu') || labelStr.includes('linux')) return 'ubuntu';
  if (labelStr.includes('windows')) return 'windows';
  if (labelStr.includes('macos')) return 'macos';
  return 'ubuntu'; // default assumption
}

function calculateMinutes(run: WorkflowRun): number {
  const durationMs = new Date(run.updated_at) - new Date(run.run_started_at);
  const minutes = Math.ceil(durationMs / 60000);
  const runnerType = detectRunnerType(run.labels || []);
  return minutes * MULTIPLIERS[runnerType];
}
```

### Aggregation Strategy

- As each workflow run is fetched, calculate weighted minutes immediately
- Accumulate per-repo totals and per-workflow totals in Map structures
- After all repos scanned: convert Maps to sorted arrays for rendering
- Keep top 20 repos and top 10 workflows per repo (configurable in future)

### Performance Considerations

- Async generator prevents UI blocking (yields between repos)
- Use React.memo() for result list items (avoid re-renders during live updates)
- Limit displayed results to prevent scroll lag (virtualization not needed for ~30 repos)

### Date Filtering

- GitHub API: filter runs with `created` parameter: `>=${30 days ago in ISO format}`
- Client-side fallback: if API doesn't filter correctly, check `run_started_at` and reject runs outside window

## Testing Strategy & Dependencies

### Testing Approach (MVP)

- **Manual testing** for OAuth flow (requires real GitHub account)
- **Unit tests** for runnerMultipliers.ts (pure functions, easy to test)
- **Unit tests** for data aggregation logic in githubService.ts (mock API responses)
- **No E2E tests** for MVP (would require Detox/Maestro setup, adds complexity)
- **Test error scenarios manually:** rate limits, network failures, empty repos

### Core Dependencies

```json
{
  "expo": "~52.0.0",              // Latest Expo SDK
  "expo-router": "~4.0.0",        // File-based routing
  "expo-auth-session": "~6.0.0",  // OAuth flow
  "expo-secure-store": "~14.0.0", // Token storage
  "expo-crypto": "~14.0.0",       // Required by auth-session
  "react": "18.3.1",
  "react-native": "0.76.5",
  "typescript": "~5.3.0"
}
```

**No external UI libraries** - React Native built-ins only:
- View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, FlatList
- StyleSheet for all styling
- No react-native-paper, no NativeBase, no UI kit

### Development Workflow

- **Expo Go** for initial development (may have SecureStore/OAuth limitations)
- **Development build** recommended for full SecureStore + OAuth testing
- **Environment variables** via .env (not committed): `GITHUB_OAUTH_CLIENT_ID`
- **README documentation** for OAuth app setup and development setup

## Future Enhancements (Out of Scope for MVP)

- Historical tracking and trend analysis
- Export results (CSV, JSON)
- Push notifications for cost spikes
- Configurable multipliers (for GitHub Enterprise pricing)
- Workflow-level drill-down (show individual runs)
- Cost estimates in dollars (requires pricing API or config)
- Filter by date range (currently fixed to 30 days)
- Support for self-hosted runners

## Success Criteria

MVP is successful if:
1. Users can authenticate via GitHub OAuth without manual token creation
2. App scans up to 30 repos and displays ranked results within 30 seconds
3. Runner multipliers are applied correctly (manual verification against GitHub UI)
4. Rate limit errors show partial results instead of crashing
5. Token persists between app restarts (no re-login required)
6. Dark theme is consistent across all screens
7. App builds and runs on both iOS and Android (Expo Go + dev builds)

## Open Questions

- None remaining after brainstorming session.

## Decision Log

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-03-11 | Use expo-auth-session instead of manual token input | Better UX, aligns with OAuth pattern, no cloud dependencies |
| 2026-03-11 | Single-screen progressive approach | Immediate feedback for long scans, simpler than multi-screen navigation |
| 2026-03-11 | Stop at 30 most recently pushed repos | Catches active workflows, simple logic for MVP |
| 2026-03-11 | Show partial results on rate limit | Partial data is still valuable, graceful degradation |
| 2026-03-11 | Configurable run limit (default 100) | Flexibility for power users, keeps MVP fast |
| 2026-03-11 | Group workflows by repo in results | Clearer attribution than global aggregation |
| 2026-03-11 | Org filter with "All" default and multi-org dropdown | Handles both single-org and multi-org users naturally |
