import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { QuotaUsage } from '../types/github';

interface QuotaDashboardProps {
  quotaUsage: QuotaUsage;
}

export default function QuotaDashboard({ quotaUsage }: QuotaDashboardProps) {
  const {
    totalQuota,
    usedMinutes,
    remainingMinutes,
    percentageUsed,
    billingPeriod,
    repoBreakdown
  } = quotaUsage;

  const formatDate = (date: Date) => {
    const month = date.toLocaleString('en-US', { month: 'short' });
    const day = date.getDate();
    return `${month} ${day}`;
  };

  const periodText = `${formatDate(billingPeriod.start)} - ${formatDate(billingPeriod.end)}, ${billingPeriod.start.getFullYear()}`;

  const quotaBarData = [
    {
      value: usedMinutes,
      label: 'Used',
      frontColor: '#f85149',
    },
    {
      value: remainingMinutes,
      label: 'Remaining',
      frontColor: '#238636',
    }
  ];

  const repoBarData = repoBreakdown.slice(0, 10).map(repo => ({
    value: repo.minutes,
    label: repo.repoFullName.split('/')[1] || repo.repoFullName,
    frontColor: repo.color,
  }));

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Quota Dashboard</Text>

      <View style={styles.summary}>
        <Text style={styles.summaryText}>
          {usedMinutes} / {totalQuota} minutes used ({percentageUsed.toFixed(1)}%)
        </Text>
        <Text style={styles.periodText}>
          Billing Period: {periodText}
        </Text>
      </View>

      <View style={styles.chartSection}>
        <Text style={styles.chartTitle}>Quota Usage</Text>
        <BarChart
          data={quotaBarData}
          width={300}
          height={200}
          barWidth={60}
          spacing={40}
          noOfSections={5}
          yAxisThickness={0}
          xAxisThickness={0}
          yAxisTextStyle={{ color: '#8b949e' }}
          xAxisLabelTextStyle={{ color: '#8b949e', fontSize: 12 }}
          showGradient
          backgroundColor="#161b22"
          isAnimated
          maxValue={Math.max(totalQuota, usedMinutes) * 1.1}
          rulesType="solid"
          rulesColor="#30363d"
          referenceLine1Position={totalQuota}
          referenceLine1Config={{
            color: '#ffa657',
            thickness: 3,
            dashWidth: 8,
            dashGap: 4,
            labelText: `Limit: ${totalQuota}`,
            labelTextStyle: { color: '#ffa657', fontSize: 14, fontWeight: 'bold' }
          }}
          showReferenceLine1
        />
      </View>

      {repoBarData.length > 0 && (
        <View style={styles.chartSection}>
          <Text style={styles.chartTitle}>Top Repositories</Text>
          <BarChart
            data={repoBarData}
            width={300}
            height={Math.max(200, repoBarData.length * 40)}
            barWidth={30}
            spacing={20}
            noOfSections={5}
            yAxisThickness={0}
            xAxisThickness={0}
            yAxisTextStyle={{ color: '#8b949e' }}
            xAxisLabelTextStyle={{ color: '#8b949e', fontSize: 10 }}
            showGradient
            backgroundColor="#161b22"
            isAnimated
            horizontal
          />
        </View>
      )}

      {repoBreakdown.length === 0 && (
        <View style={styles.chartSection}>
          <Text style={styles.noUsage}>No Actions usage this billing period</Text>
        </View>
      )}
    </ScrollView>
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
