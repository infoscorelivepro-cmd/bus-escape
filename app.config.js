// Estende app.json senza sostituirlo: aggiunge plugin nativi e ID AdMob
// letti dalle variabili d'ambiente. Se gli ID mancano, usa gli App ID di TEST
// di Google, così la build parte anche senza account AdMob.
const TEST_ANDROID_APP_ID = 'ca-app-pub-3940256099942544~3347511713';
const TEST_IOS_APP_ID = 'ca-app-pub-3940256099942544~1458002511';

module.exports = ({ config }) => {
  const plugins = [...(config.plugins || [])].filter(
    (p) => (Array.isArray(p) ? p[0] : p) !== 'react-native-google-mobile-ads'
  );

  plugins.push([
    'react-native-google-mobile-ads',
    {
      androidAppId: process.env.ADMOB_ANDROID_APP_ID || TEST_ANDROID_APP_ID,
      iosAppId: process.env.ADMOB_IOS_APP_ID || TEST_IOS_APP_ID,
      userTrackingUsageDescription:
        'Usiamo questo identificativo per mostrarti pubblicità più pertinenti e tenere Bus Escape gratuito.',
    },
  ]);
  if (!plugins.includes('expo-audio')) plugins.push('expo-audio');

  return {
    ...config,
    name: config.name || 'Bus Escape',
    slug: config.slug || 'bus-escape',
    ios: {
      bundleIdentifier: process.env.IOS_BUNDLE_ID || 'com.montescuro.busescape',
      buildNumber: '1',
      supportsTablet: true,
      ...config.ios,
      infoPlist: { ITSAppUsesNonExemptEncryption: false, ...(config.ios && config.ios.infoPlist) },
    },
    android: {
      package: process.env.ANDROID_PACKAGE || 'com.montescuro.busescape',
      versionCode: 1,
      ...config.android,
    },
    plugins,
    extra: {
      ...config.extra,
      eas: {
        ...(config.extra && config.extra.eas),
        ...(process.env.EAS_PROJECT_ID ? { projectId: process.env.EAS_PROJECT_ID } : {}),
      },
    },
  };
};
