import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { RefreshCw, LogOut } from 'lucide-react-native';
import { useNavigation } from 'expo-router';
import { getToken, storeToken, clearToken } from '../services/authService';
import { fetchCurrentUser, fetchPersonalRepos, calculateQuotaUsage, fetchWorkflowRuns, aggregateRunMinutes } from '../services/githubService';
import { getCurrentBillingPeriod, getQuotaForPeriod } from '../utils/billingPeriod';
import { QuotaUsage, RepoMinutes, WorkflowMinutes } from '../types/github';
import LoginButton from '../components/LoginButton';
import RepoResults from '../components/RepoResults';
import WorkflowResults from '../components/WorkflowResults';
import QuotaDashboard from '../components/QuotaDashboard';

type AppState = 'loading' | 'unauthenticated' | 'authenticated' | 'loading_quota' | 'results';

export default function Index() {
  const navigation = useNavigation();
  const [state, setState] = useState<AppState>('loading');
  const [token, setToken] = useState<string | null>(null);
  const [repos, setRepos] = useState<RepoMinutes[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [quotaUsage, setQuotaUsage] = useState<QuotaUsage | null>(null);

  // Check for stored token on mount
  useEffect(() => {
    checkStoredToken();
  }, []);

  // Set header buttons when authenticated
  useEffect(() => {
    if (state === 'results' || state === 'loading_quota') {
      navigation.setOptions({
        headerRight: () => (
          <View style={styles.headerButtons}>
            <TouchableOpacity
              onPress={handleRefresh}
              style={styles.iconButton}
              disabled={state === 'loading_quota'}
            >
              <RefreshCw size={20} color={state === 'loading_quota' ? '#30363d' : '#58a6ff'} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleLogout} style={styles.iconButton}>
              <LogOut size={20} color="#f85149" />
            </TouchableOpacity>
          </View>
        ),
      });
    } else {
      navigation.setOptions({
        headerRight: () => null,
      });
    }
  }, [state]);

  async function checkStoredToken() {
    const storedToken = await getToken();
    if (storedToken) {
      setToken(storedToken);
      try {
        await loadQuotaData(storedToken);
      } catch (error) {
        await clearToken();
        setToken(null);
        setState('unauthenticated');
      }
    } else {
      setState('unauthenticated');
    }
  }

  async function loadQuotaData(authToken: string) {
    setState('loading_quota');

    try {
      const user = await fetchCurrentUser(authToken);
      const personalRepos = await fetchPersonalRepos(authToken, user.login);
      const billingPeriod = getCurrentBillingPeriod();

      const collectedRepos: RepoMinutes[] = [];
      const scanErrors: string[] = [];

      for (const repo of personalRepos) {
        try {
          const runs = await fetchWorkflowRuns(authToken, repo.full_name, 100);

          const periodRuns = runs.filter(run => {
            const runDate = new Date(run.run_started_at);
            return runDate >= billingPeriod.start && runDate <= billingPeriod.end;
          });

          if (periodRuns.length > 0) {
            const workflowMap = aggregateRunMinutes(periodRuns);
            const workflows: WorkflowMinutes[] = Array.from(workflowMap.entries()).map(([name, minutes]) => ({
              workflowName: name,
              minutes,
              runCount: periodRuns.filter(r => r.name === name).length
            }));

            const totalMinutes = workflows.reduce((sum, w) => sum + w.minutes, 0);

            collectedRepos.push({
              repoFullName: repo.full_name,
              repoOwner: repo.owner.login,
              totalMinutes,
              workflows: workflows.sort((a, b) => b.minutes - a.minutes).slice(0, 10)
            });
          }
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : 'Unknown error';
          scanErrors.push(`${repo.full_name}: ${errorMsg}`);
          console.warn(`Failed to scan ${repo.full_name}:`, error);
        }
      }

      const quota = getQuotaForPeriod();
      const usage = calculateQuotaUsage(collectedRepos, billingPeriod, quota);
      setQuotaUsage(usage);

      setRepos(collectedRepos.sort((a, b) => b.totalMinutes - a.totalMinutes).slice(0, 20));
      setErrors(scanErrors);

      setState('results');
    } catch (error) {
      alert(`Failed to load quota: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setState('authenticated');
    }
  }

  async function handleLoginSuccess(newToken: string) {
    await storeToken(newToken);
    setToken(newToken);
    await loadQuotaData(newToken);
  }

  function handleLoginError(error: string) {
    alert(`Login failed: ${error}`);
  }

  async function handleRefresh() {
    if (token) {
      await loadQuotaData(token);
    }
  }

  async function handleLogout() {
    await clearToken();
    setToken(null);
    setRepos([]);
    setErrors([]);
    setQuotaUsage(null);
    setState('unauthenticated');
  }

  if (state === 'loading') {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Loading...</Text>
      </View>
    );
  }

  if (state === 'unauthenticated') {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>GitHub Actions Monitor</Text>
        <Text style={styles.subtitle}>
          Track your biggest GitHub Actions minutes spenders
        </Text>
        <LoginButton onSuccess={handleLoginSuccess} onError={handleLoginError} />
      </View>
    );
  }

  if (state === 'loading_quota') {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Loading quota usage...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {state === 'results' && quotaUsage && (
        <QuotaDashboard quotaUsage={quotaUsage} />
      )}

      {state === 'results' && (
        <>
          <RepoResults repos={repos} />
          <WorkflowResults repos={repos} />

          {errors.length > 0 && (
            <View style={styles.errors}>
              <Text style={styles.errorsTitle}>Errors ({errors.length}):</Text>
              {errors.slice(0, 5).map((error, i) => (
                <Text key={i} style={styles.errorText}>{error}</Text>
              ))}
            </View>
          )}
        </>
      )}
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
  headerButtons: {
    flexDirection: 'row',
    gap: 12,
    marginRight: 8
  },
  iconButton: {
    padding: 8,
    backgroundColor: '#161b22',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#30363d'
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
    textAlign: 'center'
  },
  subtitle: {
    fontSize: 16,
    color: '#8b949e',
    marginBottom: 32,
    textAlign: 'center'
  },
  text: {
    fontSize: 16,
    color: '#c9d1d9'
  },
  errors: {
    margin: 16,
    padding: 16,
    backgroundColor: '#21262d',
    borderRadius: 6,
    borderLeftWidth: 4,
    borderLeftColor: '#f85149'
  },
  errorsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f85149',
    marginBottom: 8
  },
  errorText: {
    fontSize: 12,
    color: '#8b949e',
    marginBottom: 4
  }
});
