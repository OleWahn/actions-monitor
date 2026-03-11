import React, { useState } from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { buildAuthUrl } from '../services/authService';
import * as WebBrowser from 'expo-web-browser';

interface LoginButtonProps {
  onSuccess: (token: string) => void;
  onError: (error: string) => void;
}

export default function LoginButton({ onSuccess, onError }: LoginButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    try {
      setLoading(true);
      const authUrl = buildAuthUrl();

      const result = await WebBrowser.openAuthSessionAsync(
        authUrl,
        'githubmonitor://'
      );

      if (result.type === 'success' && result.url) {
        const url = new URL(result.url);
        const code = url.searchParams.get('code');

        if (code) {
          onSuccess(code);
        } else {
          onError('No authorization code received');
        }
      } else if (result.type === 'cancel') {
        onError('Login cancelled');
      }
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableOpacity
      style={styles.button}
      onPress={handleLogin}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={styles.buttonText}>Login with GitHub</Text>
      )}
    </TouchableOpacity>
  );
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
  }
});
