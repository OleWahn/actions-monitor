import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import Carousel from 'react-native-reanimated-carousel';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { router } from 'expo-router';
import { QuotaUsage } from '../types/github';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface QuotaDashboardProps {
  quotaUsage: QuotaUsage;
}

export default function QuotaDashboard({ quotaUsage }: QuotaDashboardProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const carouselRef = useRef<any>(null);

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
    onPress: () => {
      router.push({
        pathname: '/repo-details',
        params: { repoName: repo.repoFullName }
      });
    }
  }));

  const renderLegend = (data: { color: string; label: string; value: number; repoFullName?: string }[]) => (
    <View style={styles.legend}>
      {data.map((item, index) => {
        const content = (
          <>
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />
            <Text style={[styles.legendText, item.repoFullName && styles.legendTextClickable]} numberOfLines={1}>
              {item.label}: {item.value.toLocaleString()} min {item.repoFullName ? '→' : ''}
            </Text>
          </>
        );

        if (item.repoFullName) {
          return (
            <TouchableOpacity
              key={index}
              style={styles.legendItem}
              onPress={() => {
                router.push({
                  pathname: '/repo-details',
                  params: { repoName: item.repoFullName }
                });
              }}
            >
              {content}
            </TouchableOpacity>
          );
        }

        return (
          <View key={index} style={styles.legendItem}>
            {content}
          </View>
        );
      })}
    </View>
  );

  const carouselData = [
    {
      title: 'Quota Usage',
      render: () => (
        <View style={styles.slideContent}>
          <PieChart
            data={quotaPieData}
            donut
            radius={90}
            innerRadius={60}
            innerCircleColor="#161b22"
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
      )
    },
    ...(repoPieData.length > 0 ? [{
      title: 'Top Repositories',
      render: () => (
        <View style={styles.slideContent}>
          <PieChart
            data={repoPieData}
            donut
            radius={90}
            innerRadius={60}
            innerCircleColor="#161b22"
            focusOnPress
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
              value: repo.minutes,
              repoFullName: repo.repoFullName
            }))
          )}
        </View>
      )
    }] : [])
  ];

  return (
    <View style={styles.container}>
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

      <View style={styles.carouselContainer}>
        <Text style={styles.chartTitle}>{carouselData[currentSlide]?.title}</Text>
        <View style={styles.carouselWrapper}>
          {carouselData.length > 1 && currentSlide > 0 && (
            <TouchableOpacity
              style={[styles.chevronButton, styles.chevronLeft]}
              onPress={() => carouselRef.current?.prev()}
            >
              <ChevronLeft size={24} color="#58a6ff" />
            </TouchableOpacity>
          )}
          <Carousel
            ref={carouselRef}
            width={SCREEN_WIDTH - 64}
            height={320}
            data={carouselData}
            onSnapToItem={(index) => setCurrentSlide(index)}
            renderItem={({ item }) => item.render()}
            mode="parallax"
            modeConfig={{
              parallaxScrollingScale: 0.9,
              parallaxScrollingOffset: 50,
            }}
          />
          {carouselData.length > 1 && currentSlide < carouselData.length - 1 && (
            <TouchableOpacity
              style={[styles.chevronButton, styles.chevronRight]}
              onPress={() => carouselRef.current?.next()}
            >
              <ChevronRight size={24} color="#58a6ff" />
            </TouchableOpacity>
          )}
        </View>
        {carouselData.length > 1 && (
          <View style={styles.pagination}>
            {carouselData.map((_, index) => (
              <View
                key={index}
                style={[
                  styles.paginationDot,
                  currentSlide === index && styles.paginationDotActive
                ]}
              />
            ))}
          </View>
        )}
      </View>

      {repoBreakdown.length === 0 && (
        <View style={styles.chartSection}>
          <Text style={styles.noUsage}>No Actions usage this billing period</Text>
        </View>
      )}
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
  carouselContainer: {
    alignItems: 'center',
    marginTop: 16
  },
  carouselWrapper: {
    position: 'relative',
    width: '100%',
    alignItems: 'center'
  },
  chevronButton: {
    position: 'absolute',
    top: '50%',
    transform: [{ translateY: -12 }],
    zIndex: 10,
    backgroundColor: '#161b22',
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#30363d'
  },
  chevronLeft: {
    left: -20
  },
  chevronRight: {
    right: -20
  },
  slideContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20
  },
  chartSection: {
    alignItems: 'center',
    minWidth: 200,
    marginBottom: 16
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
    gap: 8
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#30363d'
  },
  paginationDotActive: {
    backgroundColor: '#58a6ff',
    width: 24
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
  legendTextClickable: {
    color: '#58a6ff',
    textDecorationLine: 'underline'
  },
  noUsage: {
    color: '#8b949e',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 60
  }
});
