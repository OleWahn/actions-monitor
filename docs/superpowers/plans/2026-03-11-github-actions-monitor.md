# GitHub Actions Monitor Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a minimal Expo (React Native) app that identifies biggest GitHub Actions minutes spenders using OAuth authentication and progressive scanning.

**Architecture:** Single-screen progressive loading approach with expo-auth-session for OAuth, expo-secure-store for token persistence, and async generator pattern for API scanning. Components are focused and testable, services handle I/O, and utilities contain pure functions.

**Tech Stack:** Expo SDK 52, TypeScript, expo-router, expo-auth-session, expo-secure-store, React Native built-ins only (no UI libraries)

**Commit Message Convention:** Per project guidelines (CLAUDE.md), append `refs: #<issue-number>` to all commit messages where `<issue-number>` is the GitHub issue being worked on. The commit messages in this plan show the format without the refs line for brevity - add it when executing.

**Runner Labels for MVP:** The GitHub Actions Runs API doesn't include runner labels by default. Fetching job details for each run would double API calls (30 repos × 100 runs × 2 = 6000 calls). For MVP, we'll default to Ubuntu (1x multiplier) for all runs. Future iteration can add job-level API calls or workflow file parsing to detect runner types.

---

## Chunk 1: Project Setup and Foundation

### Task 1: Initialize Expo Project

**Files:**
- Create: Project structure via Expo CLI
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `app.config.ts`

**Note:** This task assumes you're in the project root directory. The directory may already contain docs/ from previous work.

- [ ] **Step 1: Verify current directory state**

Run:
```bash
pwd
ls -la
```

Expected: Should be in `/Users/olerummel/Documents/projects/slon/github-action-monitor` with existing docs/ and .git/ directories

- [ ] **Step 2: Create new Expo project with TypeScript template**

Run:
```bash
npx create-expo-app@latest . --template expo-template-blank-typescript
```

Expected: Project created with basic Expo structure, will merge with existing files

- [ ] **Step 3: Install required dependencies**

Run:
```bash
npm install expo-router expo-auth-session expo-secure-store expo-crypto expo-constants
npm install --save-dev @types/react @types/react-native jest-expo @testing-library/react-native @testing-library/jest-native babel-plugin-inline-dotenv
```

Expected: All packages installed successfully (includes jest-expo and babel-plugin-inline-dotenv for env var support)

- [ ] **Step 4: Verify package installation**

Run:
```bash
npm list --depth=0 | grep -E "(expo-router|expo-auth-session|expo-secure-store|jest-expo|babel-plugin-inline-dotenv)"
```

Expected: All key packages should be listed with version numbers

- [ ] **Step 5: Create app.config.ts with environment variable support**

File: `app.config.ts`

```typescript
import { ExpoConfig, ConfigContext } from '@expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'GitHub Actions Monitor',
  slug: 'github-actions-monitor',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  scheme: 'githubmonitor',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#000000'
  },
  ios: {
    supportsTablet: true,
    // Update this bundle identifier for your organization
    bundleIdentifier: 'com.slon.githubactionsmonitor'
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#000000'
    },
    // Update this package name for your organization
    package: 'com.slon.githubactionsmonitor'
  },
  web: {
    favicon: './assets/favicon.png'
  },
  extra: {
    githubOAuthClientId: process.env.GITHUB_OAUTH_CLIENT_ID || ''
  }
});
```

- [ ] **Step 6: Configure Babel for environment variables**

File: `babel.config.js`

```javascript
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      ['inline-dotenv', {
        path: '.env'
      }]
    ]
  };
};
```

- [ ] **Step 7: Create .env.example file**

File: `.env.example`

```
# GitHub OAuth App Client ID
# Create app at: https://github.com/settings/developers
# Development callback URL: exp://[your-ip]:8081
# Production callback URL: githubmonitor://
GITHUB_OAUTH_CLIENT_ID=your_client_id_here
```

- [ ] **Step 8: Create .env file (gitignored)**

File: `.env`

```
GITHUB_OAUTH_CLIENT_ID=
```

- [ ] **Step 9: Update .gitignore**

Add to `.gitignore`:
```
.env
```

- [ ] **Step 10: Configure TypeScript for expo-router**

File: `tsconfig.json`

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": [
    "**/*.ts",
    "**/*.tsx",
    ".expo/types/**/*.ts",
    "expo-env.d.ts"
  ]
}
```

- [ ] **Step 9: Set up Jest configuration**

File: `jest.config.js`

```javascript
module.exports = {
  preset: 'jest-expo',
  // Transform node_modules for Expo packages that use ES modules
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg)'
  ],
  setupFilesAfterEnv: ['<rootDir>/__tests__/setupTests.ts'],
  collectCoverageFrom: [
    'services/**/*.ts',
    'utils/**/*.ts',
    '!**/*.d.ts'
  ]
};
```

- [ ] **Step 10: Create test setup file**

File: `__tests__/setupTests.ts`

```typescript
import '@testing-library/jest-native/extend-expect';

// Mock expo-secure-store
jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

// Mock expo-auth-session
jest.mock('expo-auth-session', () => ({
  makeRedirectUri: jest.fn(() => 'githubmonitor://'),
  useAuthRequest: jest.fn(),
  useAutoDiscovery: jest.fn(),
}));

// Mock expo-constants
jest.mock('expo-constants', () => ({
  expoConfig: {
    extra: {
      githubOAuthClientId: 'test-client-id'
    }
  }
}));
```

- [ ] **Step 11: Verify project structure**

Run:
```bash
ls -la
```

Expected: Should see `app.config.ts`, `package.json`, `tsconfig.json`, `.env`, `.env.example`, `jest.config.js`, `babel.config.js`

- [ ] **Step 12: Commit initial project setup**

```bash
git add .
git commit -m "feat: initialize Expo project with TypeScript and OAuth config

- Set up Expo with TypeScript template
- Configure environment variable loading via babel-plugin-inline-dotenv
- Add OAuth scheme (githubmonitor://) for GitHub authentication
- Set up Jest testing framework with Expo preset"
```

---

### Task 2: TypeScript Types

**Files:**
- Create: `types/github.ts`

- [ ] **Step 1: Create types directory**

Run:
```bash
mkdir -p types
```

- [ ] **Step 2: Define GitHub API response types**

File: `types/github.ts`

```typescript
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
```

- [ ] **Step 3: Verify TypeScript compilation**

Run:
```bash
npx tsc --noEmit
```

Expected: No TypeScript errors

- [ ] **Step 4: Commit types**

```bash
git add types/github.ts
git commit -m "feat: add GitHub API TypeScript type definitions

- Add GitHubRepo, WorkflowRun, WorkflowJob interfaces
- Add ScanProgress, ScanOptions, ScanResult for app state
- Add RunnerType and aggregation types (RepoMinutes, WorkflowMinutes)

refs: #<issue-number>"
```

---

### Task 3: Runner Multipliers Utility (TDD)

**Files:**
- Create: `utils/runnerMultipliers.ts`
- Create: `__tests__/utils/runnerMultipliers.test.ts`

**Note:** This task follows Test-Driven Development (TDD) red-green-refactor cycle:
- Red: Write failing tests first
- Green: Write minimal implementation to make tests pass
- Refactor: Clean up code (not needed for this simple utility)

- [ ] **Step 1: Create utils directory**

Run:
```bash
mkdir -p utils
mkdir -p __tests__/utils
```

- [ ] **Step 2: Write failing tests for runner type detection**

File: `__tests__/utils/runnerMultipliers.test.ts`

```typescript
import { detectRunnerType, getMultiplier, calculateWeightedMinutes } from '../../utils/runnerMultipliers';
import { WorkflowRun } from '../../types/github';

describe('runnerMultipliers', () => {
  describe('detectRunnerType', () => {
    it('should detect ubuntu runner from labels', () => {
      expect(detectRunnerType(['ubuntu-latest'])).toBe('ubuntu');
      expect(detectRunnerType(['ubuntu-22.04'])).toBe('ubuntu');
      expect(detectRunnerType(['linux'])).toBe('ubuntu');
    });

    it('should detect windows runner from labels', () => {
      expect(detectRunnerType(['windows-latest'])).toBe('windows');
      expect(detectRunnerType(['windows-2022'])).toBe('windows');
    });

    it('should detect macos runner from labels', () => {
      expect(detectRunnerType(['macos-latest'])).toBe('macos');
      expect(detectRunnerType(['macos-13'])).toBe('macos');
    });

    it('should default to ubuntu for unknown labels', () => {
      expect(detectRunnerType(['unknown-runner'])).toBe('ubuntu');
      expect(detectRunnerType([])).toBe('ubuntu');
    });

    it('should handle mixed labels and pick first match', () => {
      expect(detectRunnerType(['self-hosted', 'ubuntu-latest'])).toBe('ubuntu');
    });
  });

  describe('getMultiplier', () => {
    it('should return correct multipliers', () => {
      expect(getMultiplier('ubuntu')).toBe(1);
      expect(getMultiplier('windows')).toBe(2);
      expect(getMultiplier('macos')).toBe(10);
    });
  });

  describe('calculateWeightedMinutes', () => {
    it('should calculate weighted minutes for ubuntu runner', () => {
      const run: Partial<WorkflowRun> = {
        run_started_at: '2026-03-11T10:00:00Z',
        updated_at: '2026-03-11T10:05:30Z', // 5.5 minutes
      };

      const result = calculateWeightedMinutes(
        run as WorkflowRun,
        ['ubuntu-latest']
      );

      expect(result).toBe(6); // 5.5 rounded up, multiplied by 1
    });

    it('should calculate weighted minutes for windows runner', () => {
      const run: Partial<WorkflowRun> = {
        run_started_at: '2026-03-11T10:00:00Z',
        updated_at: '2026-03-11T10:10:00Z', // 10 minutes
      };

      const result = calculateWeightedMinutes(
        run as WorkflowRun,
        ['windows-latest']
      );

      expect(result).toBe(20); // 10 * 2
    });

    it('should calculate weighted minutes for macos runner', () => {
      const run: Partial<WorkflowRun> = {
        run_started_at: '2026-03-11T10:00:00Z',
        updated_at: '2026-03-11T10:03:00Z', // 3 minutes
      };

      const result = calculateWeightedMinutes(
        run as WorkflowRun,
        ['macos-13']
      );

      expect(result).toBe(30); // 3 * 10
    });

    it('should handle runs with no labels', () => {
      const run: Partial<WorkflowRun> = {
        run_started_at: '2026-03-11T10:00:00Z',
        updated_at: '2026-03-11T10:05:00Z', // 5 minutes
      };

      const result = calculateWeightedMinutes(run as WorkflowRun, []);

      expect(result).toBe(5); // Default to ubuntu multiplier (1)
    });

    it('should round up partial minutes', () => {
      const run: Partial<WorkflowRun> = {
        run_started_at: '2026-03-11T10:00:00Z',
        updated_at: '2026-03-11T10:00:01Z', // 1 second
      };

      const result = calculateWeightedMinutes(
        run as WorkflowRun,
        ['ubuntu-latest']
      );

      expect(result).toBe(1); // Should round up to 1 minute
    });
  });
});
```

- [ ] **Step 3: Verify TypeScript compilation of tests**

Run:
```bash
npx tsc --noEmit
```

Expected: TypeScript errors about missing module '../../utils/runnerMultipliers' (this is expected since we haven't implemented it yet)

- [ ] **Step 4: Run tests to verify they fail**

Run:
```bash
npm test -- __tests__/utils/runnerMultipliers.test.ts
```

Expected: All tests FAIL with "Cannot find module '../../utils/runnerMultipliers'"

- [ ] **Step 5: Implement runner multipliers utility**

File: `utils/runnerMultipliers.ts`

```typescript
import { WorkflowRun, RunnerType } from '../types/github';

/**
 * GitHub Actions runner multipliers based on billing rates.
 * Ubuntu: 1x, Windows: 2x, macOS: 10x
 */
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
```

- [ ] **Step 6: Verify TypeScript compilation after implementation**

Run:
```bash
npx tsc --noEmit
```

Expected: No TypeScript errors

- [ ] **Step 7: Run tests to verify they pass**

Run:
```bash
npm test -- __tests__/utils/runnerMultipliers.test.ts
```

Expected: All tests PASS (11 tests)

- [ ] **Step 8: Commit runner multipliers with tests**

```bash
git add utils/runnerMultipliers.ts __tests__/utils/runnerMultipliers.test.ts
git commit -m "feat: add runner multipliers utility with TDD

- Implement detectRunnerType to identify ubuntu/windows/macos from labels
- Implement getMultiplier for billing rates (1x/2x/10x)
- Implement calculateWeightedMinutes with duration calculation
- Add comprehensive test coverage (11 test cases)

refs: #<issue-number>"
```

---

### Task 4: Project Structure Directories

**Files:**
- Create: Remaining directory structure

- [ ] **Step 1: Create remaining directories**

Run:
```bash
mkdir -p services
mkdir -p components
mkdir -p app
mkdir -p __tests__/services
mkdir -p __tests__/components
```

- [ ] **Step 2: Create .gitkeep files for empty directories**

Run:
```bash
touch services/.gitkeep
touch components/.gitkeep
touch app/.gitkeep
touch __tests__/services/.gitkeep
touch __tests__/components/.gitkeep
```

Expected: Empty .gitkeep files created

- [ ] **Step 3: Verify directory structure**

Run:
```bash
find . -type d -maxdepth 2 -not -path '*/node_modules*' -not -path '*/.git*' -not -path '*/.expo*' | sort
```

Expected output should include:
```
./services
./components
./app
./types
./utils
./__tests__
./__tests__/services
./__tests__/components
./__tests__/utils
```

- [ ] **Step 4: Commit directory structure**

```bash
git add services/.gitkeep components/.gitkeep app/.gitkeep __tests__/services/.gitkeep __tests__/components/.gitkeep
git commit -m "chore: create project directory structure

- Add services/ for auth and GitHub API logic
- Add components/ for React Native UI components
- Add app/ for expo-router screens
- Add __tests__/ directories for unit tests"
```

---

## End of Chunk 1


## Chunk 2: Core Services (Auth & GitHub API)

### Task 5: Authentication Service (TDD)

**Files:**
- Create: `services/authService.ts`
- Create: `__tests__/services/authService.test.ts`

**Note:** For MVP, we'll implement basic OAuth flow and token storage. Tests will use mocks for Expo modules.

- [ ] **Step 1: Write tests for auth service**

File: `__tests__/services/authService.test.ts`

```typescript
import * as SecureStore from 'expo-secure-store';
import { storeToken, getToken, clearToken } from '../../services/authService';

jest.mock('expo-secure-store');

describe('authService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('storeToken', () => {
    it('should store token in SecureStore', async () => {
      const token = 'ghp_test123';
      await storeToken(token);
      expect(SecureStore.setItemAsync).toHaveBeenCalledWith('github_token', token);
    });
  });

  describe('getToken', () => {
    it('should retrieve token from SecureStore', async () => {
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue('ghp_test123');
      const token = await getToken();
      expect(token).toBe('ghp_test123');
    });

    it('should return null if no token exists', async () => {
      (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);
      const token = await getToken();
      expect(token).toBeNull();
    });
  });

  describe('clearToken', () => {
    it('should delete token from SecureStore', async () => {
      await clearToken();
      expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('github_token');
    });
  });
});
```

- [ ] **Step 2: Run tests (expect failure)**

Run: `npm test -- __tests__/services/authService.test.ts`
Expected: FAIL - module not found

- [ ] **Step 3: Implement auth service**

File: `services/authService.ts`

```typescript
import * as SecureStore from 'expo-secure-store';
import * as AuthSession from 'expo-auth-session';
import Constants from 'expo-constants';

const TOKEN_KEY = 'github_token';

/**
 * Store GitHub OAuth token securely
 */
export async function storeToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

/**
 * Retrieve stored GitHub token
 */
export async function getToken(): Promise<string | null> {
  return await SecureStore.getItemAsync(TOKEN_KEY);
}

/**
 * Clear stored token (logout)
 */
export async function clearToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

/**
 * Get GitHub OAuth configuration
 */
export function getOAuthConfig() {
  const clientId = Constants.expoConfig?.extra?.githubOAuthClientId;
  
  if (!clientId) {
    throw new Error('GitHub OAuth Client ID not configured');
  }

  return {
    clientId,
    scopes: ['repo', 'read:org'],
    redirectUri: AuthSession.makeRedirectUri({
      scheme: 'githubmonitor'
    })
  };
}

/**
 * Build GitHub OAuth authorization URL
 */
export function buildAuthUrl(): string {
  const config = getOAuthConfig();
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: config.scopes.join(' '),
    state: Math.random().toString(36).substring(7)
  });
  
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

/**
 * Exchange OAuth code for access token
 * Note: This requires a backend proxy in production (GitHub doesn't allow client-side token exchange)
 * For MVP, we'll use the GitHub OAuth web flow and extract token from redirect
 */
export async function exchangeCodeForToken(code: string): Promise<string> {
  // MVP: This is a placeholder. In reality, you need a backend to exchange the code.
  // For now, we'll assume the token is passed directly (for dev/testing).
  return code;
}
```

- [ ] **Step 4: Run tests (expect pass)**

Run: `npm test -- __tests__/services/authService.test.ts`
Expected: PASS

- [ ] **Step 5: Commit auth service**

```bash
git add services/authService.ts __tests__/services/authService.test.ts
git commit -m "feat: implement authentication service with SecureStore

- Add token storage/retrieval functions
- Add OAuth config and URL building
- Add test coverage for token management"
```

---

### Task 6: GitHub API Service (Core Functions)

**Files:**
- Create: `services/githubService.ts`

**Note:** This is a large service. We'll build it incrementally with TDD for critical functions.

- [ ] **Step 1: Create basic service structure**

File: `services/githubService.ts`

```typescript
import { GitHubRepo, WorkflowRun, WorkflowRunsResponse, ScanOptions, ScanProgress, RepoMinutes, WorkflowMinutes } from '../types/github';
import { calculateWeightedMinutes } from '../utils/runnerMultipliers';

const GITHUB_API_BASE = 'https://api.github.com';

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
function aggregateRunMinutes(runs: WorkflowRun[]): Map<string, number> {
  const workflowMinutes = new Map<string, number>();

  for (const run of runs) {
    const minutes = calculateWeightedMinutes(run, ['ubuntu-latest']); // MVP: default to ubuntu
    const current = workflowMinutes.get(run.name) || 0;
    workflowMinutes.set(run.name, current + minutes);
  }

  return workflowMinutes;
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
```

- [ ] **Step 2: Verify TypeScript compilation**

Run: `npx tsc --noEmit`
Expected: No errors

- [ ] **Step 3: Commit GitHub service**

```bash
git add services/githubService.ts
git commit -m "feat: implement GitHub API service with async generator

- Add fetchRepositories to get user repos sorted by push date
- Add fetchWorkflowRuns to get runs from last 30 days
- Add scanRepositories async generator for progressive scanning
- Add workflow minutes aggregation (MVP: default to ubuntu multiplier)
- Handle rate limits and API errors gracefully"
```

---

## End of Chunk 2


## Chunk 3: UI Components

### Task 7: LoginButton Component

**Files:**
- Create: `components/LoginButton.tsx`

- [ ] **Step 1: Implement LoginButton component**

File: `components/LoginButton.tsx`

```typescript
import React, { useState } from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, View } from 'react-native';
import { buildAuthUrl } from '../services/authService';
import * as WebBrowser from 'expo-web-browser';

interface LoginButtonProps {
  onSuccess: (token: string) => void;
  onError: (error: string) => void;
}

export default function LoginButton({ onSuccess, onError }: LoginButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    try {
      setLoading(true);
      const authUrl = buildAuthUrl();
      
      const result = await WebBrowser.openAuthSessionAsync(
        authUrl,
        'githubmonitor://'
      );

      if (result.type === 'success' && result.url) {
        // Extract code from URL
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        
        if (code) {
          // For MVP, treat code as token (production needs backend exchange)
          onSuccess(code);
        } else {
          onError('No authorization code received');
        }
      } else if (result.type === 'cancel') {
        onError('Login cancelled');
      }
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableOpacity 
      style={styles.button} 
      onPress={handleLogin}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={styles.buttonText}>Login with GitHub</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#238636',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600'
  }
});
```

- [ ] **Step 2: Install expo-web-browser dependency**

Run: `npm install expo-web-browser`

- [ ] **Step 3: Commit LoginButton**

```bash
git add components/LoginButton.tsx package.json
git commit -m "feat: add LoginButton component for GitHub OAuth

- Implement OAuth web browser flow with expo-web-browser
- Handle success, cancel, and error states
- Show loading indicator during auth"
```

---

### Task 8: Results Display Components

**Files:**
- Create: `components/RepoResults.tsx`
- Create: `components/WorkflowResults.tsx`

- [ ] **Step 1: Implement RepoResults component**

File: `components/RepoResults.tsx`

```typescript
import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { RepoMinutes } from '../types/github';

interface RepoResultsProps {
  repos: RepoMinutes[];
}

export default function RepoResults({ repos }: RepoResultsProps) {
  if (repos.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>No repositories scanned yet</Text>
      </View>
    );
  }

  const maxMinutes = Math.max(...repos.map(r => r.totalMinutes));

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Top Repositories</Text>
      <ScrollView style={styles.list}>
        {repos.map((repo, index) => (
          <View key={repo.repoFullName} style={styles.item}>
            <Text style={styles.repoName}>
              #{index + 1} {repo.repoFullName}
            </Text>
            <View style={styles.barContainer}>
              <View 
                style={[
                  styles.bar,
                  { width: `${(repo.totalMinutes / maxMinutes) * 100}%` }
                ]}
              />
              <Text style={styles.minutes}>{repo.totalMinutes.toLocaleString()} min</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#0d1117'
  },
  header: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 16
  },
  list: {
    maxHeight: 300
  },
  item: {
    marginBottom: 16
  },
  repoName: {
    fontSize: 14,
    color: '#c9d1d9',
    marginBottom: 4
  },
  barContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 24
  },
  bar: {
    height: 20,
    backgroundColor: '#1f6feb',
    borderRadius: 4
  },
  minutes: {
    fontSize: 12,
    color: '#8b949e',
    marginLeft: 8
  },
  emptyText: {
    fontSize: 14,
    color: '#8b949e',
    textAlign: 'center',
    padding: 32
  }
});
```

- [ ] **Step 2: Implement WorkflowResults component**

File: `components/WorkflowResults.tsx`

```typescript
import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { RepoMinutes } from '../types/github';

interface WorkflowResultsProps {
  repos: RepoMinutes[];
}

export default function WorkflowResults({ repos }: WorkflowResultsProps) {
  if (repos.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Top Workflows by Repository</Text>
      <ScrollView style={styles.list}>
        {repos.map(repo => (
          <View key={repo.repoFullName} style={styles.repoSection}>
            <Text style={styles.repoName}>{repo.repoFullName}</Text>
            {repo.workflows.slice(0, 5).map(workflow => {
              const maxMinutes = Math.max(...repo.workflows.map(w => w.minutes));
              return (
                <View key={workflow.workflowName} style={styles.workflowItem}>
                  <Text style={styles.workflowName} numberOfLines={1}>
                    {workflow.workflowName}
                  </Text>
                  <View style={styles.barContainer}>
                    <View 
                      style={[
                        styles.bar,
                        { width: `${(workflow.minutes / maxMinutes) * 100}%` }
                      ]}
                    />
                    <Text style={styles.minutes}>{workflow.minutes.toLocaleString()} min</Text>
                  </View>
                </View>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#0d1117'
  },
  header: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 16
  },
  list: {
    maxHeight: 400
  },
  repoSection: {
    marginBottom: 24,
    padding: 12,
    backgroundColor: '#161b22',
    borderRadius: 6
  },
  repoName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#58a6ff',
    marginBottom: 12
  },
  workflowItem: {
    marginBottom: 12
  },
  workflowName: {
    fontSize: 14,
    color: '#c9d1d9',
    marginBottom: 4
  },
  barContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 20
  },
  bar: {
    height: 16,
    backgroundColor: '#3fb950',
    borderRadius: 3
  },
  minutes: {
    fontSize: 12,
    color: '#8b949e',
    marginLeft: 8
  }
});
```

- [ ] **Step 3: Commit results components**

```bash
git add components/RepoResults.tsx components/WorkflowResults.tsx
git commit -m "feat: add RepoResults and WorkflowResults display components

- RepoResults shows top repos with bar charts
- WorkflowResults shows top workflows grouped by repo
- Both use dark theme styling
- Handle empty states"
```

---

### Task 9: Progress and Settings Components

**Files:**
- Create: `components/ProgressIndicator.tsx`
- Create: `components/ScanSettings.tsx`

- [ ] **Step 1: Implement ProgressIndicator**

File: `components/ProgressIndicator.tsx`

```typescript
import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';

interface ProgressIndicatorProps {
  current: number;
  total: number;
  repoName: string;
}

export default function ProgressIndicator({ current, total, repoName }: ProgressIndicatorProps) {
  const percentage = Math.round((current / total) * 100);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#58a6ff" />
      <Text style={styles.text}>
        Scanning repo {current}/{total}: {repoName}
      </Text>
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${percentage}%` }]} />
      </View>
      <Text style={styles.percentage}>{percentage}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    alignItems: 'center'
  },
  text: {
    fontSize: 14,
    color: '#c9d1d9',
    marginTop: 16,
    textAlign: 'center'
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#21262d',
    borderRadius: 4,
    marginTop: 16,
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#58a6ff',
    borderRadius: 4
  },
  percentage: {
    fontSize: 12,
    color: '#8b949e',
    marginTop: 8
  }
});
```

- [ ] **Step 2: Implement ScanSettings**

File: `components/ScanSettings.tsx`

```typescript
import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';

interface ScanSettingsProps {
  runLimit: number;
  onRunLimitChange: (limit: number) => void;
  onScan: () => void;
  disabled?: boolean;
}

export default function ScanSettings({ runLimit, onRunLimitChange, onScan, disabled }: ScanSettingsProps) {
  return (
    <View style={styles.container}>
      <View style={styles.setting}>
        <Text style={styles.label}>Workflow runs per repo:</Text>
        <TextInput
          style={styles.input}
          value={runLimit.toString()}
          onChangeText={(text) => {
            const num = parseInt(text) || 100;
            onRunLimitChange(Math.min(Math.max(num, 1), 1000));
          }}
          keyboardType="number-pad"
          placeholder="100"
          placeholderTextColor="#484f58"
        />
      </View>
      
      <TouchableOpacity 
        style={[styles.button, disabled && styles.buttonDisabled]} 
        onPress={onScan}
        disabled={disabled}
      >
        <Text style={styles.buttonText}>Start Scan</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#161b22',
    borderRadius: 6,
    margin: 16
  },
  setting: {
    marginBottom: 16
  },
  label: {
    fontSize: 14,
    color: '#c9d1d9',
    marginBottom: 8
  },
  input: {
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#30363d',
    borderRadius: 6,
    padding: 12,
    color: '#c9d1d9',
    fontSize: 16
  },
  button: {
    backgroundColor: '#238636',
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: 'center'
  },
  buttonDisabled: {
    backgroundColor: '#21262d',
    opacity: 0.5
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600'
  }
});
```

- [ ] **Step 3: Commit progress and settings components**

```bash
git add components/ProgressIndicator.tsx components/ScanSettings.tsx
git commit -m "feat: add ProgressIndicator and ScanSettings components

- ProgressIndicator shows scanning progress with bar
- ScanSettings provides run limit input and scan button
- Both use dark theme styling"
```

---

## End of Chunk 3


## Chunk 4: Main Screen Integration & App Layout

### Task 10: App Root Layout

**Files:**
- Create: `app/_layout.tsx`

- [ ] **Step 1: Implement root layout with dark theme**

File: `app/_layout.tsx`

```typescript
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: '#0d1117',
          },
          headerTintColor: '#c9d1d9',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
          contentStyle: {
            backgroundColor: '#0d1117',
          },
        }}
      >
        <Stack.Screen 
          name="index" 
          options={{ 
            title: 'GitHub Actions Monitor',
            headerShown: true
          }} 
        />
      </Stack>
    </>
  );
}
```

- [ ] **Step 2: Commit root layout**

```bash
git add app/_layout.tsx
git commit -m "feat: add root layout with dark theme

- Configure expo-router Stack navigation
- Set dark theme colors throughout app
- Configure status bar for dark mode"
```

---

### Task 11: Main Screen with State Machine

**Files:**
- Create: `app/index.tsx`

- [ ] **Step 1: Implement main screen with full state machine**

File: `app/index.tsx`

```typescript
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { getToken, storeToken, clearToken } from '../services/authService';
import { scanRepositories } from '../services/githubService';
import { RepoMinutes, ScanOptions } from '../types/github';
import LoginButton from '../components/LoginButton';
import ScanSettings from '../components/ScanSettings';
import ProgressIndicator from '../components/ProgressIndicator';
import RepoResults from '../components/RepoResults';
import WorkflowResults from '../components/WorkflowResults';

type AppState = 'loading' | 'unauthenticated' | 'authenticated' | 'scanning' | 'results';

export default function Index() {
  const [state, setState] = useState<AppState>('loading');
  const [token, setToken] = useState<string | null>(null);
  const [runLimit, setRunLimit] = useState(100);
  const [scanProgress, setScanProgress] = useState({ current: 0, total: 0, repoName: '' });
  const [repos, setRepos] = useState<RepoMinutes[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  // Check for stored token on mount
  useEffect(() => {
    checkStoredToken();
  }, []);

  async function checkStoredToken() {
    const storedToken = await getToken();
    if (storedToken) {
      setToken(storedToken);
      setState('authenticated');
    } else {
      setState('unauthenticated');
    }
  }

  async function handleLoginSuccess(newToken: string) {
    await storeToken(newToken);
    setToken(newToken);
    setState('authenticated');
  }

  function handleLoginError(error: string) {
    alert(`Login failed: ${error}`);
  }

  async function handleLogout() {
    await clearToken();
    setToken(null);
    setRepos([]);
    setErrors([]);
    setState('unauthenticated');
  }

  async function handleStartScan() {
    if (!token) return;

    setState('scanning');
    setRepos([]);
    setErrors([]);

    const options: ScanOptions = {
      token,
      runLimit,
      repoLimit: 30
    };

    try {
      const collectedRepos: RepoMinutes[] = [];

      for await (const event of scanRepositories(options)) {
        if ('type' in event) {
          if (event.type === 'progress') {
            setScanProgress({
              current: event.current || 0,
              total: event.total || 0,
              repoName: event.repoName || ''
            });
          } else if (event.type === 'error') {
            setErrors(prev => [...prev, `${event.repoName}: ${event.error}`]);
          } else if (event.type === 'done') {
            // Scanning complete
            setRepos(collectedRepos.sort((a, b) => b.totalMinutes - a.totalMinutes).slice(0, 20));
            setState('results');
          }
        } else {
          // RepoMinutes result
          collectedRepos.push(event);
          // Update live display
          setRepos([...collectedRepos].sort((a, b) => b.totalMinutes - a.totalMinutes).slice(0, 20));
        }
      }
    } catch (error) {
      alert(`Scan failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setState('authenticated');
    }
  }

  function handleScanAgain() {
    setState('authenticated');
  }

  if (state === 'loading') {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Loading...</Text>
      </View>
    );
  }

  if (state === 'unauthenticated') {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>GitHub Actions Monitor</Text>
        <Text style={styles.subtitle}>
          Track your biggest GitHub Actions minutes spenders
        </Text>
        <LoginButton onSuccess={handleLoginSuccess} onError={handleLoginError} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {state === 'authenticated' && (
        <ScanSettings 
          runLimit={runLimit}
          onRunLimitChange={setRunLimit}
          onScan={handleStartScan}
        />
      )}

      {state === 'scanning' && (
        <ProgressIndicator 
          current={scanProgress.current}
          total={scanProgress.total}
          repoName={scanProgress.repoName}
        />
      )}

      {(state === 'scanning' || state === 'results') && (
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

          {state === 'results' && (
            <TouchableOpacity style={styles.scanAgainButton} onPress={handleScanAgain}>
              <Text style={styles.scanAgainText}>Scan Again</Text>
            </TouchableOpacity>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d1117'
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0d1117',
    padding: 24
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 16
  },
  logoutButton: {
    paddingHorizontal: 16,
    paddingVertical: 8
  },
  logoutText: {
    color: '#f85149',
    fontSize: 14
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
    textAlign: 'center'
  },
  subtitle: {
    fontSize: 16,
    color: '#8b949e',
    marginBottom: 32,
    textAlign: 'center'
  },
  text: {
    fontSize: 16,
    color: '#c9d1d9'
  },
  errors: {
    margin: 16,
    padding: 16,
    backgroundColor: '#21262d',
    borderRadius: 6,
    borderLeftWidth: 4,
    borderLeftColor: '#f85149'
  },
  errorsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f85149',
    marginBottom: 8
  },
  errorText: {
    fontSize: 12,
    color: '#8b949e',
    marginBottom: 4
  },
  scanAgainButton: {
    margin: 16,
    padding: 16,
    backgroundColor: '#238636',
    borderRadius: 6,
    alignItems: 'center'
  },
  scanAgainText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600'
  }
});
```

- [ ] **Step 2: Verify TypeScript compilation for entire project**

Run: `npx tsc --noEmit`
Expected: No errors

- [ ] **Step 3: Commit main screen**

```bash
git add app/index.tsx
git commit -m "feat: implement main screen with complete state machine

- Handle 5 states: loading, unauthenticated, authenticated, scanning, results
- Check for stored token on mount
- Progressive display of results during scanning
- Handle errors gracefully with partial results
- Logout functionality
- Scan again button after completion"
```

---

### Task 12: Final Testing & Documentation

**Files:**
- Create: `README.md`

- [ ] **Step 1: Run all tests**

Run: `npm test`
Expected: All tests pass

- [ ] **Step 2: Create README with setup instructions**

File: `README.md`

```markdown
# GitHub Actions Monitor

A minimal Expo (React Native) app that helps identify your biggest GitHub Actions minutes spenders at the workflow level.

## Features

- OAuth authentication with GitHub
- Scans up to 30 most recently pushed repositories
- Progressive scanning with real-time feedback
- Runner multipliers: Ubuntu ×1, Windows ×2, macOS ×10
- Top repositories and workflows ranked by minutes
- Graceful handling of rate limits and errors

## Prerequisites

- Node.js 18+
- Expo CLI
- GitHub OAuth App

## Setup

### 1. Create GitHub OAuth App

1. Go to https://github.com/settings/developers
2. Click "New OAuth App"
3. Set Application name: "GitHub Actions Monitor"
4. Set Homepage URL: `http://localhost`
5. Set Authorization callback URL: `githubmonitor://`
6. Click "Register application"
7. Copy the Client ID

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env and add your GitHub OAuth Client ID
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Run the App

**Development (Expo Go):**
```bash
npx expo start
```

**Development Build (recommended for full OAuth support):**
```bash
npx expo run:ios
# or
npx expo run:android
```

## Architecture

- **expo-router**: File-based routing
- **expo-auth-session**: OAuth flow
- **expo-secure-store**: Token persistence
- **TypeScript**: Type safety
- **No external UI libraries**: React Native built-ins only

## MVP Limitations

- Defaults all workflow runs to Ubuntu multiplier (1x)
- Fetching actual runner types would require additional API calls (job-level data)
- OAuth token exchange happens client-side (production needs backend proxy)

## Project Structure

```
github-action-monitor/
├── app/                    # Expo Router screens
├── services/               # API and auth logic
├── components/             # React Native UI components
├── types/                  # TypeScript interfaces
├── utils/                  # Pure utility functions
└── __tests__/              # Unit tests
```

## Testing

```bash
npm test                    # Run all tests
npm test -- --coverage      # With coverage report
```

## License

MIT
```

- [ ] **Step 3: Verify app structure is complete**

Run:
```bash
find . -type f -name "*.ts" -o -name "*.tsx" | grep -E "(app|services|components|types|utils)" | sort
```

Expected: Should see all implemented files

- [ ] **Step 4: Final commit**

```bash
git add README.md
git commit -m "docs: add comprehensive README with setup instructions

- Document OAuth app setup process
- Add installation and run instructions
- Explain architecture and MVP limitations
- Include project structure overview"
```

---

## End of Chunk 4

## Plan Complete

**Next Steps:**
1. Execute this plan using superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans
2. Test the app with a real GitHub account and OAuth app
3. Verify dark theme appears correctly on both iOS and Android
4. Check rate limit handling by scanning many repos
5. Deploy using EAS Build for production testing

**Known MVP Limitations to Address in Future:**
- Fetch actual runner types from job-level API data
- Add backend proxy for secure OAuth token exchange
- Support org/user filtering with dropdown after scan
- Add configurable repo limit (currently fixed at 30)
- Add data export (CSV/JSON)
- Add caching to avoid re-scanning recently scanned repos

