const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Disable HMR for web to avoid platform parameter errors
if (process.env.EXPO_PUBLIC_PLATFORM === 'web') {
  config.server = {
    ...config.server,
    hmr: false
  };
}

module.exports = config;
