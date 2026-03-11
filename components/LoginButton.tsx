import React, { useState, useEffect, useRef } from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, View, Linking } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { initiateDeviceFlow, pollForAccessToken } from '../services/authService';

interface LoginButtonProps {
  onSuccess: (token: string) => void;
  onError: (error: string) => void;
}

type LoginState =
  | { phase: 'initial' }
  | { phase: 'loading' }
  | { phase: 'show_code'; deviceCode: string; userCode: string; verificationUri: string; expiresAt: number; interval: number }
  | { phase: 'error'; message: string };

export default function LoginButton({ onSuccess, onError }: LoginButtonProps) {
  const [loginState, setLoginState] = useState<LoginState>({ phase: 'initial' });
  const [timeRemaining, setTimeRemaining] = useState(0);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const handleLogin = async () => {
    try {
      setLoginState({ phase: 'loading' });
      const data = await initiateDeviceFlow();

      const expiresAt = Date.now() + data.expires_in * 1000;
      setLoginState({
        phase: 'show_code',
        deviceCode: data.device_code,
        userCode: data.user_code,
        verificationUri: data.verification_uri,
        expiresAt,
        interval: data.interval
      });

      setTimeRemaining(data.expires_in);
      startPolling(data.device_code, data.interval);
      startTimer(expiresAt);
    } catch (error) {
      setLoginState({ phase: 'error', message: error instanceof Error ? error.message : 'Login failed' });
    }
  };

  const startPolling = (deviceCode: string, interval: number) => {
    let pollInterval = interval * 1000;

    const poll = async () => {
      const result = await pollForAccessToken(deviceCode);

      if (result.status === 'success') {
        cleanup();
        onSuccess(result.accessToken);
      } else if (result.status === 'pending') {
        pollingRef.current = setTimeout(poll, pollInterval);
      } else if (result.status === 'slow_down') {
        pollInterval = result.newInterval * 1000;
        pollingRef.current = setTimeout(poll, pollInterval);
      } else {
        cleanup();
        setLoginState({ phase: 'error', message: result.error });
        onError(result.error);
      }
    };

    pollingRef.current = setTimeout(poll, pollInterval);
  };

  const startTimer = (expiresAt: number) => {
    const tick = () => {
      const remaining = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
      setTimeRemaining(remaining);

      if (remaining <= 0) {
        cleanup();
        setLoginState({ phase: 'error', message: 'Code expired. Please try again.' });
        onError('Code expired');
      } else {
        timerRef.current = setTimeout(tick, 1000);
      }
    };
    tick();
  };

  const cleanup = () => {
    if (pollingRef.current) clearTimeout(pollingRef.current);
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  useEffect(() => cleanup, []);

  if (loginState.phase === 'initial') {
    return (
      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>Login with GitHub</Text>
      </TouchableOpacity>
    );
  }

  if (loginState.phase === 'loading') {
    return (
      <View style={styles.button}>
        <ActivityIndicator color="#fff" />
      </View>
    );
  }

  if (loginState.phase === 'show_code') {
    return (
      <View style={styles.codeContainer}>
        <Text style={styles.instructionText}>Complete authorization on GitHub</Text>

        <View style={styles.codeBox}>
          <Text style={styles.codeLabel}>Enter this code:</Text>
          <Text style={styles.userCode}>{loginState.userCode}</Text>
          <TouchableOpacity
            style={styles.copyButton}
            onPress={() => Clipboard.setStringAsync(loginState.userCode)}
          >
            <Text style={styles.copyText}>Copy Code</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.openButton}
          onPress={() => Linking.openURL(loginState.verificationUri)}
        >
          <Text style={styles.openButtonText}>Open GitHub</Text>
        </TouchableOpacity>

        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color="#8b949e" />
          <Text style={styles.statusText}>Waiting for authorization...</Text>
        </View>

        <Text style={styles.timerText}>
          Expires in {Math.floor(timeRemaining / 60)}:{String(timeRemaining % 60).padStart(2, '0')}
        </Text>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => {
            cleanup();
            setLoginState({ phase: 'initial' });
          }}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loginState.phase === 'error') {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>{loginState.message}</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => setLoginState({ phase: 'initial' })}
        >
          <Text style={styles.retryText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#238636',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600'
  },
  codeContainer: {
    backgroundColor: '#161b22',
    padding: 24,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#30363d',
    alignItems: 'center',
    minWidth: 320
  },
  instructionText: {
    color: '#c9d1d9',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 20,
    textAlign: 'center'
  },
  codeBox: {
    backgroundColor: '#0d1117',
    padding: 20,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#30363d',
    alignItems: 'center',
    marginBottom: 16,
    width: '100%'
  },
  codeLabel: {
    color: '#8b949e',
    fontSize: 12,
    marginBottom: 8,
    textTransform: 'uppercase'
  },
  userCode: {
    color: '#58a6ff',
    fontSize: 32,
    fontWeight: 'bold',
    letterSpacing: 4,
    fontFamily: 'monospace',
    marginBottom: 12
  },
  copyButton: {
    backgroundColor: '#238636',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6
  },
  copyText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600'
  },
  openButton: {
    backgroundColor: '#238636',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 6,
    width: '100%',
    alignItems: 'center',
    marginBottom: 16
  },
  openButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600'
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8
  },
  statusText: {
    color: '#8b949e',
    fontSize: 14,
    marginLeft: 8
  },
  timerText: {
    color: '#8b949e',
    fontSize: 12,
    marginBottom: 16,
    fontFamily: 'monospace'
  },
  cancelButton: {
    paddingVertical: 8
  },
  cancelText: {
    color: '#f85149',
    fontSize: 14
  },
  errorContainer: {
    backgroundColor: '#161b22',
    padding: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#f85149',
    alignItems: 'center'
  },
  errorText: {
    color: '#f85149',
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center'
  },
  retryButton: {
    backgroundColor: '#238636',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 6
  },
  retryText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600'
  }
});
