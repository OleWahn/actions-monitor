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

    expect(getByText(/1450 \/ 2000 minutes used \(72\.5%\)/)).toBeTruthy();
  });

  it('should display billing period', () => {
    const { getByText } = render(<QuotaDashboard quotaUsage={mockQuotaUsage} />);

    expect(getByText(/Dec 1 - Dec 31, 2024/)).toBeTruthy();
  });

  it('should render quota usage chart', () => {
    const { getByText } = render(<QuotaDashboard quotaUsage={mockQuotaUsage} />);

    expect(getByText('Quota Usage')).toBeTruthy();
    expect(getByText('Top Repositories')).toBeTruthy();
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
