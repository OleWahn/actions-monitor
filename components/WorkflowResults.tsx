import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { RepoMinutes } from '../types/github';

interface WorkflowResultsProps {
  repos: RepoMinutes[];
}

export default function WorkflowResults({ repos }: WorkflowResultsProps) {
  if (repos.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Top Workflows by Repository</Text>
      <ScrollView style={styles.list}>
        {repos.map(repo => {
          const maxMinutes = Math.max(...repo.workflows.map(w => w.minutes)) || 1;
          return (
            <View key={repo.repoFullName} style={styles.repoSection}>
              <Text style={styles.repoName}>{repo.repoFullName}</Text>
              {repo.workflows.slice(0, 5).map(workflow => {
                const workflowUrl = `https://github.com/${repo.repoFullName}/actions?query=workflow%3A"${encodeURIComponent(workflow.workflowName)}"`;
                return (
                  <View key={workflow.workflowName} style={styles.workflowItem}>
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
          );
        })}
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
    maxHeight: 400
  },
  repoSection: {
    marginBottom: 24,
    padding: 12,
    backgroundColor: '#0d1117',
    borderRadius: 6
  },
  repoName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#58a6ff',
    marginBottom: 12
  },
  workflowItem: {
    marginBottom: 12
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
  }
});
