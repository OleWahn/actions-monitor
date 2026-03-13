import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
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

  const isOverQuota = usedMinutes > totalQuota;

  const quotaPieData = [
    {
      value: usedMinutes,
      color: isOverQuota ? '#f85149' : '#58a6ff',
      text: `${usedMinutes}`,
      focused: true
    },
    {
      value: remainingMinutes,
      color: '#238636',
      text: `${remainingMinutes}`
    }
  ];

  const repoPieData = repoBreakdown.slice(0, 8).map(repo => ({
    value: repo.minutes,
    color: repo.color,
    text: repo.repoFullName.split('/')[1] || repo.repoFullName,
  }));

  const renderLegend = (data: { color: string; label: string; value: number }[]) => (
    <View style={styles.legend}>
      {data.map((item, index) => (
        <View key={index} style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: item.color }]} />
          <Text style={styles.legendText} numberOfLines={1}>
            {item.label}: {item.value.toLocaleString()} min
          </Text>
        </View>
      ))}
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Quota Dashboard</Text>

      <View style={styles.summary}>
        <Text style={[styles.summaryText, isOverQuota && styles.overQuotaText]}>
          {usedMinutes} / {totalQuota} minutes used ({percentageUsed.toFixed(1)}%)
        </Text>
        {isOverQuota && (
          <Text style={styles.warningText}>
            ⚠️ Over quota by {usedMinutes - totalQuota} minutes
          </Text>
        )}
        <Text style={styles.periodText}>
          Billing Period: {periodText}
        </Text>
      </View>

      <View style={styles.chartsRow}>
        <View style={styles.chartSection}>
          <Text style={styles.chartTitle}>Quota Usage</Text>
          <PieChart
            data={quotaPieData}
            donut
            radius={80}
            innerRadius={50}
            backgroundColor="transparent"
            centerLabelComponent={() => (
              <View style={styles.centerLabel}>
                <Text style={styles.centerLabelValue}>{percentageUsed.toFixed(0)}%</Text>
                <Text style={styles.centerLabelText}>Used</Text>
              </View>
            )}
          />
          {renderLegend([
            { color: isOverQuota ? '#f85149' : '#58a6ff', label: 'Used', value: usedMinutes },
            { color: '#238636', label: 'Remaining', value: remainingMinutes }
          ])}
        </View>

        {repoPieData.length > 0 && (
          <View style={styles.chartSection}>
            <Text style={styles.chartTitle}>Top Repositories</Text>
            <PieChart
              data={repoPieData}
              donut
              radius={80}
              innerRadius={50}
              backgroundColor="transparent"
              centerLabelComponent={() => (
                <View style={styles.centerLabel}>
                  <Text style={styles.centerLabelValue}>{repoBreakdown.length}</Text>
                  <Text style={styles.centerLabelText}>Repos</Text>
                </View>
              )}
            />
            {renderLegend(
              repoBreakdown.slice(0, 5).map(repo => ({
                color: repo.color,
                label: repo.repoFullName.split('/')[1] || repo.repoFullName,
                value: repo.minutes
              }))
            )}
          </View>
        )}
      </View>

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
  summary: {
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#30363d'
  },
  summaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 4
  },
  overQuotaText: {
    color: '#f85149'
  },
  warningText: {
    fontSize: 14,
    color: '#ffa657',
    textAlign: 'center',
    marginBottom: 8,
    fontWeight: '600'
  },
  periodText: {
    fontSize: 14,
    color: '#8b949e',
    textAlign: 'center'
  },
  chartsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    gap: 16
  },
  chartSection: {
    alignItems: 'center',
    minWidth: 200,
    marginBottom: 16
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#c9d1d9',
    marginBottom: 16,
    textAlign: 'center'
  },
  centerLabel: {
    alignItems: 'center'
  },
  centerLabelValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff'
  },
  centerLabelText: {
    fontSize: 12,
    color: '#8b949e'
  },
  legend: {
    marginTop: 16,
    width: 200
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8
  },
  legendText: {
    fontSize: 12,
    color: '#c9d1d9',
    flex: 1
  },
  noUsage: {
    color: '#8b949e',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 60
  }
});
