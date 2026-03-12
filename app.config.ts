import { ExpoConfig, ConfigContext } from '@expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'GitHub Actions Monitor',
  slug: 'github-actions-monitor',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#000000'
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.slon.githubactionsmonitor'
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#000000'
    },
    package: 'com.slon.githubactionsmonitor'
  },
  web: {
    favicon: './assets/favicon.png',
    bundler: 'metro',
    output: 'single'
  },
  plugins: ['expo-router'],
  extra: {
    githubOAuthClientId: process.env.GITHUB_OAUTH_CLIENT_ID || '',
    router: {
      origin: false
    },
    eas: {
      projectId: 'github-actions-monitor'
    }
  },
  experiments: {
    typedRoutes: false
  }
});
