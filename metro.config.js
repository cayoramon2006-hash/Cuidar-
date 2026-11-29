// https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// A pasta "backend" é o servidor Node.js e não faz parte do app.
// Sem isto o Metro monitoraria os arquivos dela (incluindo node_modules) à toa.
const existing = config.resolver.blockList;
config.resolver.blockList = [
  ...(Array.isArray(existing) ? existing : existing ? [existing] : []),
  /[\\/]backend[\\/].*/,
];

module.exports = config;
