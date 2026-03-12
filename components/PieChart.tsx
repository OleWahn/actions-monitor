import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, G } from 'react-native-svg';

export interface ChartSlice {
  label: string;
  value: number;
  color: string;
}

interface PieChartProps {
  data: ChartSlice[];
  size?: number;
}

/**
 * Reusable SVG pie chart component.
 * Renders slices and legend with percentages.
 */
export default function PieChart({ data, size = 200 }: PieChartProps) {
  if (data.length === 0) {
    return (
      <View style={styles.container}>
        <Text style={styles.noData}>No data</Text>
      </View>
    );
  }

  const total = data.reduce((sum, slice) => sum + slice.value, 0);
  const radius = size / 2;
  const center = size / 2;

  // Calculate pie slices
  let currentAngle = -90; // Start at top (12 o'clock)
  const slices = data.map((slice) => {
    const percentage = (slice.value / total) * 100;
    const sliceAngle = (slice.value / total) * 360;

    // Ensure minimum 5 degree angle for visibility
    const displayAngle = Math.max(sliceAngle, 5);

    const startAngle = currentAngle * (Math.PI / 180);
    const endAngle = (currentAngle + displayAngle) * (Math.PI / 180);

    const x1 = center + radius * Math.cos(startAngle);
    const y1 = center + radius * Math.sin(startAngle);
    const x2 = center + radius * Math.cos(endAngle);
    const y2 = center + radius * Math.sin(endAngle);

    const largeArcFlag = displayAngle > 180 ? 1 : 0;

    const pathData = [
      `M ${center} ${center}`,
      `L ${x1} ${y1}`,
      `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
      'Z'
    ].join(' ');

    currentAngle += sliceAngle;

    return {
      pathData,
      color: slice.color,
      label: slice.label,
      value: slice.value,
      percentage: percentage.toFixed(1)
    };
  });

  return (
    <View style={styles.container}>
      <Svg width={size} height={size} testID="pie-chart">
        <G>
          {slices.map((slice, index) => (
            <Path
              key={index}
              d={slice.pathData}
              fill={slice.color}
            />
          ))}
        </G>
      </Svg>

      <View style={styles.legend}>
        {slices.map((slice, index) => (
          <View key={index} style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: slice.color }]} />
            <Text style={styles.legendText}>
              {slice.label}: {slice.value} ({slice.percentage}%)
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 16
  },
  noData: {
    color: '#8b949e',
    fontSize: 14
  },
  legend: {
    marginTop: 16,
    width: '100%'
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8
  },
  legendColor: {
    width: 16,
    height: 16,
    borderRadius: 3,
    marginRight: 8
  },
  legendText: {
    color: '#c9d1d9',
    fontSize: 14
  }
});
