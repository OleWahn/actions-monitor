const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Disable HMR for web to avoid platform parameter errors
config.server = {
  ...config.server,
  enhanceMiddleware: (middleware) => {
    return (req, res, next) => {
      // Fix HMR setup for web
      if (req.url.includes('?platform=web')) {
        req.url = req.url.replace(/hot=false/, 'hot=true');
      }
      return middleware(req, res, next);
    };
  },
};

module.exports = config;
