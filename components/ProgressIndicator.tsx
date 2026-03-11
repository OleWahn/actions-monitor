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
