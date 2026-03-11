import '@testing-library/react-native/extend-expect';

jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

jest.mock('expo-auth-session', () => ({
  makeRedirectUri: jest.fn(() => 'githubmonitor://'),
  useAuthRequest: jest.fn(),
  useAutoDiscovery: jest.fn(),
}));

jest.mock('expo-constants', () => ({
  expoConfig: {
    extra: {
      githubOAuthClientId: 'test-client-id'
    }
  }
}));
