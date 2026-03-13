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

  const maxMinutes = Math.max(...repos.map(r => r.totalMinutes)) || 1;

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
    backgroundColor: '#161b22',
    margin: 16,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#30363d'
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
