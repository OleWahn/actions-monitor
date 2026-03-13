import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { DeviceCodeResponse, DeviceFlowPollResult } from '../types/github';

const TOKEN_KEY = 'github_token';

/**
 * Get API endpoints - uses proxy on web to avoid CORS
 */
const API_ENDPOINTS = {
  deviceCode: Platform.OS === 'web'
    ? 'http://localhost:3001/api/device/code'
    : 'https://github.com/login/device/code',
  accessToken: Platform.OS === 'web'
    ? 'http://localhost:3001/api/oauth/access_token'
    : 'https://github.com/login/oauth/access_token'
};

/**
 * Cross-platform secure storage
 * Uses SecureStore on native, localStorage on web
 */
const storage = {
  async setItemAsync(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      localStorage.setItem(key, value);
    } else {
      await SecureStore.setItemAsync(key, value);
    }
  },

  async getItemAsync(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      return localStorage.getItem(key);
    } else {
      return await SecureStore.getItemAsync(key);
    }
  },

  async deleteItemAsync(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      localStorage.removeItem(key);
    } else {
      await SecureStore.deleteItemAsync(key);
    }
  }
};

/**
 * Store GitHub OAuth token securely
 */
export async function storeToken(token: string): Promise<void> {
  await storage.setItemAsync(TOKEN_KEY, token);
}

/**
 * Retrieve stored GitHub token
 */
export async function getToken(): Promise<string | null> {
  return await storage.getItemAsync(TOKEN_KEY);
}

/**
 * Clear stored token (logout)
 */
export async function clearToken(): Promise<void> {
  await storage.deleteItemAsync(TOKEN_KEY);
}

/**
 * Initiate GitHub Device Flow authentication.
 * Returns device code and user code for verification.
 */
export async function initiateDeviceFlow(): Promise<DeviceCodeResponse> {
  const clientId = Constants.expoConfig?.extra?.githubOAuthClientId;
  if (!clientId) {
    throw new Error('GitHub OAuth Client ID not configured');
  }

  const response = await fetch(API_ENDPOINTS.deviceCode, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      client_id: clientId,
      scope: 'repo read:org read:user user:email'
    })
  });

  if (!response.ok) {
    throw new Error(`Device flow failed: ${response.status}`);
  }

  return await response.json();
}

/**
 * Poll GitHub for access token using device code.
 * Returns discriminated union indicating poll result status.
 */
export async function pollForAccessToken(deviceCode: string): Promise<DeviceFlowPollResult> {
  const clientId = Constants.expoConfig?.extra?.githubOAuthClientId;
  if (!clientId) {
    throw new Error('GitHub OAuth Client ID not configured');
  }

  const response = await fetch(API_ENDPOINTS.accessToken, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      client_id: clientId,
      device_code: deviceCode,
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
    })
  });

  if (!response.ok) {
    return { status: 'error', error: `HTTP ${response.status}` };
  }

  const data = await response.json();

  // Handle error responses
  if (data.error) {
    switch (data.error) {
      case 'authorization_pending':
        return { status: 'pending' };
      case 'slow_down':
        // GitHub API requires adding 5 seconds to the interval from initiateDeviceFlow response.
        // Since this function doesn't have access to that interval, we use 10s as a safe default
        // (GitHub's typical interval is 5s, so 5s + 5s = 10s).
        return { status: 'slow_down', newInterval: 10 };
      case 'expired_token':
        return { status: 'error', error: 'Code expired. Please try again.' };
      case 'access_denied':
        return { status: 'error', error: 'Authorization denied.' };
      default:
        return { status: 'error', error: data.error };
    }
  }

  // Validate access token exists in response
  if (!data.access_token) {
    return { status: 'error', error: 'No access token in response' };
  }

  return { status: 'success', accessToken: data.access_token };
}
