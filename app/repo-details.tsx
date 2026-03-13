import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useData } from '../contexts/DataContext';

export default function RepoDetails() {
  const { repoName } = useLocalSearchParams<{ repoName: string }>();
  const { repos } = useData();

  const repo = repos.find(r => r.repoFullName === repoName);

  if (!repo) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>Repository not found</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const maxMinutes = Math.max(...repo.workflows.map(w => w.minutes)) || 1;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.repoName}>{repo.repoFullName}</Text>
        <Text style={styles.totalMinutes}>
          Total: {repo.totalMinutes.toLocaleString()} minutes
        </Text>
      </View>

      <View style={styles.workflowList}>
        <Text style={styles.sectionTitle}>Workflows</Text>
        {repo.workflows.map((workflow, index) => {
          const workflowUrl = `https://github.com/${repo.repoFullName}/actions?query=workflow%3A"${encodeURIComponent(workflow.workflowName)}"`;
          return (
            <View key={index} style={styles.workflowItem}>
              <TouchableOpacity onPress={() => Linking.openURL(workflowUrl)}>
                <Text style={styles.workflowName} numberOfLines={1}>
                  {workflow.workflowName} →
                </Text>
              </TouchableOpacity>
              <View style={styles.barContainer}>
                <View
                  style={[
                    styles.bar,
                    { width: `${(workflow.minutes / maxMinutes) * 100}%` }
                  ]}
                />
              </View>
              <Text style={styles.minutes}>
                {workflow.minutes.toLocaleString()} min ({workflow.runCount} runs)
              </Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d1117'
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0d1117',
    padding: 24
  },
  header: {
    backgroundColor: '#161b22',
    margin: 16,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#30363d'
  },
  repoName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#58a6ff',
    marginBottom: 8
  },
  totalMinutes: {
    fontSize: 16,
    color: '#c9d1d9'
  },
  workflowList: {
    backgroundColor: '#161b22',
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#30363d'
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 16
  },
  workflowItem: {
    marginBottom: 16
  },
  workflowName: {
    fontSize: 14,
    color: '#58a6ff',
    marginBottom: 4,
    textDecorationLine: 'underline'
  },
  barContainer: {
    width: '100%',
    height: 16,
    marginBottom: 4
  },
  bar: {
    height: 16,
    backgroundColor: '#3fb950',
    borderRadius: 3
  },
  minutes: {
    fontSize: 12,
    color: '#8b949e',
    marginTop: 2
  },
  emptyText: {
    fontSize: 16,
    color: '#8b949e',
    marginBottom: 16
  },
  backButton: {
    backgroundColor: '#238636',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 6
  },
  backButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600'
  }
});
