// Metro: sul web (anteprima rapida) sostituisce gli SDK nativi AdMob e RevenueCat
// con un modulo vuoto, così l'app gira nel browser in modalità simulata.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
const NATIVE_ONLY = ['react-native-google-mobile-ads', 'react-native-purchases'];
const defaultResolve = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && NATIVE_ONLY.includes(moduleName)) {
    return { type: 'sourceFile', filePath: path.join(__dirname, 'lib/web/native-stub.js') };
  }
  return defaultResolve ? defaultResolve(context, moduleName, platform) : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
