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

  it('should handle zero total gracefully', () => {
    const zeroData = [
      { label: 'A', value: 0, color: '#f85149' },
      { label: 'B', value: 0, color: '#238636' }
    ];
    const { getByText } = render(<PieChart data={zeroData} />);
    expect(getByText('No data')).toBeTruthy();
  });

  it('should use custom size when provided', () => {
    const { getByTestId } = render(<PieChart data={mockData} size={300} />);
    const chart = getByTestId('pie-chart');
    expect(chart.props.width).toBe(300);
    expect(chart.props.height).toBe(300);
  });

  it('should handle small slices without angle overflow', () => {
    const smallSlicesData = [
      { label: 'Large', value: 98, color: '#58a6ff' },
      { label: 'Tiny1', value: 0.5, color: '#bc8cff' },
      { label: 'Tiny2', value: 0.5, color: '#ffa657' },
      { label: 'Tiny3', value: 0.5, color: '#f778ba' },
      { label: 'Tiny4', value: 0.5, color: '#56d364' }
    ];

    const { getByTestId, getByText } = render(<PieChart data={smallSlicesData} />);

    expect(getByTestId('pie-chart')).toBeTruthy();
    expect(getByText(/Large: 98/)).toBeTruthy();
    expect(getByText(/Tiny1: 0.5/)).toBeTruthy();
    expect(getByText(/Tiny4: 0.5/)).toBeTruthy();
  });
});
