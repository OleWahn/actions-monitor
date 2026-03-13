module.exports = {
  projects: [
    {
      displayName: 'utils',
      testMatch: ['<rootDir>/__tests__/utils/**/*.test.ts'],
      testEnvironment: 'node',
      transform: {
        '^.+\\.tsx?$': ['babel-jest', { configFile: './babel.config.js' }],
      },
    },
    {
      displayName: 'react-native',
      preset: 'jest-expo',
      testMatch: ['<rootDir>/__tests__/**/*.test.[jt]s?(x)'],
      testPathIgnorePatterns: ['<rootDir>/__tests__/utils/'],
      transformIgnorePatterns: [
        'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|react-native-gifted-charts|gifted-charts-core)'
      ],
      setupFilesAfterEnv: ['<rootDir>/__tests__/setupTests.ts'],
    }
  ],
  collectCoverageFrom: [
    'services/**/*.ts',
    'utils/**/*.ts',
    '!**/*.d.ts'
  ]
};
