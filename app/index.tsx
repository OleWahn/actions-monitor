import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { getToken, storeToken, clearToken } from '../services/authService';
import { scanRepositories } from '../services/githubService';
import { RepoMinutes, ScanOptions } from '../types/github';
import LoginButton from '../components/LoginButton';
import ScanSettings from '../components/ScanSettings';
import ProgressIndicator from '../components/ProgressIndicator';
import RepoResults from '../components/RepoResults';
import WorkflowResults from '../components/WorkflowResults';

type AppState = 'loading' | 'unauthenticated' | 'authenticated' | 'scanning' | 'results';

export default function Index() {
  const [state, setState] = useState<AppState>('loading');
  const [token, setToken] = useState<string | null>(null);
  const [runLimit, setRunLimit] = useState(100);
  const [scanProgress, setScanProgress] = useState({ current: 0, total: 0, repoName: '' });
  const [repos, setRepos] = useState<RepoMinutes[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  // Check for stored token on mount
  useEffect(() => {
    checkStoredToken();
  }, []);

  async function checkStoredToken() {
    const storedToken = await getToken();
    if (storedToken) {
      setToken(storedToken);
      setState('authenticated');
    } else {
      setState('unauthenticated');
    }
  }

  async function handleLoginSuccess(newToken: string) {
    await storeToken(newToken);
    setToken(newToken);
    setState('authenticated');
  }

  function handleLoginError(error: string) {
    alert(`Login failed: ${error}`);
  }

  async function handleLogout() {
    await clearToken();
    setToken(null);
    setRepos([]);
    setErrors([]);
    setState('unauthenticated');
  }

  async function handleStartScan() {
    if (!token) return;

    setState('scanning');
    setRepos([]);
    setErrors([]);

    const options: ScanOptions = {
      token,
      runLimit,
      repoLimit: 30
    };

    try {
      const collectedRepos: RepoMinutes[] = [];

      for await (const event of scanRepositories(options)) {
        if ('type' in event) {
          if (event.type === 'progress') {
            setScanProgress({
              current: event.current || 0,
              total: event.total || 0,
              repoName: event.repoName || ''
            });
          } else if (event.type === 'error') {
            setErrors(prev => [...prev, `${event.repoName}: ${event.error}`]);
          } else if (event.type === 'done') {
            // Scanning complete
            setRepos(collectedRepos.sort((a, b) => b.totalMinutes - a.totalMinutes).slice(0, 20));
            setState('results');
          }
        } else {
          // RepoMinutes result
          collectedRepos.push(event);
          // Update live display
          setRepos([...collectedRepos].sort((a, b) => b.totalMinutes - a.totalMinutes).slice(0, 20));
        }
      }
    } catch (error) {
      alert(`Scan failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setState('authenticated');
    }
  }

  function handleScanAgain() {
    setState('authenticated');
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

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {state === 'authenticated' && (
        <ScanSettings
          runLimit={runLimit}
          onRunLimitChange={setRunLimit}
          onScan={handleStartScan}
        />
      )}

      {state === 'scanning' && (
        <ProgressIndicator
          current={scanProgress.current}
          total={scanProgress.total}
          repoName={scanProgress.repoName}
        />
      )}

      {(state === 'scanning' || state === 'results') && (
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

          {state === 'results' && (
            <TouchableOpacity style={styles.scanAgainButton} onPress={handleScanAgain}>
              <Text style={styles.scanAgainText}>Scan Again</Text>
            </TouchableOpacity>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 16
  },
  logoutButton: {
    paddingHorizontal: 16,
    paddingVertical: 8
  },
  logoutText: {
    color: '#f85149',
    fontSize: 14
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
  },
  scanAgainButton: {
    margin: 16,
    padding: 16,
    backgroundColor: '#238636',
    borderRadius: 6,
    alignItems: 'center'
  },
  scanAgainText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600'
  }
});
