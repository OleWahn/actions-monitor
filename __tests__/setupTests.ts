import '@testing-library/jest-native/extend-expect';

(global as any).__ExpoImportMetaRegistry = {};
(global as any).structuredClone = global.structuredClone || ((obj: any) => JSON.parse(JSON.stringify(obj)));

jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn(),
  getItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

jest.mock('expo-constants', () => ({
  default: {
    expoConfig: {
      extra: {
        githubOAuthClientId: 'test-client-id'
      }
    }
  }
}));
