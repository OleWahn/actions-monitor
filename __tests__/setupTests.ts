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

jest.mock('react-native-reanimated-carousel', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: ({ renderItem, data }: any) => {
      return React.createElement('View', {}, data.map((item: any, index: number) => renderItem({ item, index })));
    }
  };
});

jest.mock('react-native-gesture-handler', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    GestureHandlerRootView: ({ children, ...props }: any) => React.createElement(View, props, children),
    GestureDetector: View,
    Gesture: {},
    PanGestureHandler: View,
  };
});
