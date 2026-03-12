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

  const quotaPieData: ChartSlice[] = [
    {
      label: 'Used',
      value: usedMinutes,
      color: '#f85149'
    },
    {
      label: 'Remaining',
      value: remainingMinutes,
      color: '#238636'
    }
  ];

  const repoBreakdownPieData: ChartSlice[] = repoBreakdown.map(repo => ({
    label: repo.repoFullName,
    value: repo.minutes,
    color: repo.color
  }));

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
