import { fetchCurrentUser, fetchPersonalRepos, calculateQuotaUsage } from '../../services/githubService';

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
  beforeEach(() => {
    global.fetch = jest.fn();
  });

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

  it('should throw on 401', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 401
    });

    await expect(fetchPersonalRepos('token123', 'user')).rejects.toThrow('Unauthorized');
  });

  it('should throw on 403', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 403
    });

    await expect(fetchPersonalRepos('token123', 'user')).rejects.toThrow('Rate limit exceeded');
  });
});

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
      { repoFullName: 'user/tiny1', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny2', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny3', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny4', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny5', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny6', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny7', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny8', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny9', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny10', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny11', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny12', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny13', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny14', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny15', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny16', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny17', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny18', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny19', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny20', totalMinutes: 1, workflows: [] },
      { repoFullName: 'user/tiny21', totalMinutes: 1, workflows: [] }
    ];

    const quotaUsage = calculateQuotaUsage(repos, {
      start: new Date(2024, 11, 1),
      end: new Date(2024, 11, 31)
    }, 2000);

    // Should still show "Other" even if all below threshold
    // Each repo is 1/21 = 4.76% which is <= 5%
    expect(quotaUsage.repoBreakdown).toHaveLength(1);
    expect(quotaUsage.repoBreakdown[0].repoFullName).toBe('Other');
    expect(quotaUsage.repoBreakdown[0].minutes).toBe(21);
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
