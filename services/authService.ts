import * as SecureStore from 'expo-secure-store';
import * as AuthSession from 'expo-auth-session';
import Constants from 'expo-constants';

const TOKEN_KEY = 'github_token';

/**
 * Store GitHub OAuth token securely
 */
export async function storeToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

/**
 * Retrieve stored GitHub token
 */
export async function getToken(): Promise<string | null> {
  return await SecureStore.getItemAsync(TOKEN_KEY);
}

/**
 * Clear stored token (logout)
 */
export async function clearToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

/**
 * Get GitHub OAuth configuration
 */
export function getOAuthConfig() {
  const clientId = Constants.expoConfig?.extra?.githubOAuthClientId;

  if (!clientId) {
    throw new Error('GitHub OAuth Client ID not configured');
  }

  return {
    clientId,
    scopes: ['repo', 'read:org'],
    redirectUri: AuthSession.makeRedirectUri({
      scheme: 'githubmonitor'
    })
  };
}

/**
 * Build GitHub OAuth authorization URL
 */
export function buildAuthUrl(): string {
  const config = getOAuthConfig();
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: config.scopes.join(' '),
    state: Math.random().toString(36).substring(7)
  });

  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

/**
 * Exchange OAuth code for access token
 * Note: This requires a backend proxy in production (GitHub doesn't allow client-side token exchange)
 * For MVP, we'll use the GitHub OAuth web flow and extract token from redirect
 */
export async function exchangeCodeForToken(code: string): Promise<string> {
  // MVP: This is a placeholder. In reality, you need a backend to exchange the code.
  // For now, we'll assume the token is passed directly (for dev/testing).
  return code;
}
