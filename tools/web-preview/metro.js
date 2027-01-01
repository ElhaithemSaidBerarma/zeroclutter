// Metro settings for the web preview (see README.md). Loaded by metro.config.js only when WEB_PREVIEW=1.
const path = require('path');

const here = (file) => path.join(__dirname, file);
const ROOT = path.resolve(__dirname, '../..');
const APP_CODE = ['app', 'src', 'modules', 'tools'].map((d) => path.join(ROOT, d) + path.sep);

const FAKES = {
  // Expo's web build points imports of 'react-native' at single react-native-web files.
  'react-native': 'react-native.ts',
  'react-native-web/dist/index': 'react-native.ts',
  'react-native-web/dist/exports/Platform': 'rn-platform.ts',
  'react-native-web/dist/exports/Alert': 'rn-alert.ts',
  'react-native-web/dist/exports/NativeModules': 'rn-nativemodules.ts',
  'expo-media-library': 'media-library.ts',
  'expo-media-library/legacy': 'media-library.ts',
  'expo-file-system': 'file-system.ts',
  'expo-image': 'image.tsx',
  'expo-symbols': 'symbols.tsx',
  'expo-router/entry': 'entry.ts',
  nativewind: 'nativewind.ts',
  'react-native-safe-area-context': 'safe-area.tsx',
  'drizzle-orm/expo-sqlite/migrator': 'migrator.ts',
};
/** Phone-only libraries: the app already checks that they exist before using them. */
const PHONE_ONLY = [
  'react-native-google-mobile-ads',
  'react-native-purchases',
  '@sentry/react-native',
  'expo-dev-client',
];

module.exports = function webPreview(config) {
  const base = config.resolver.resolveRequest;
  config.resolver.assetExts.push('wasm');
  config.resolver.resolveRequest = (context, name, platform) => {
    const from = context.originModulePath;
    if (PHONE_ONLY.includes(name)) return { type: 'empty' };
    const appFile = from === path.join(ROOT, 'index.ts') || APP_CODE.some((dir) => from.startsWith(dir));
    if (appFile && !from.startsWith(here(''))) {
      const fake = name.endsWith('modules/file-scanner') ? 'file-scanner.ts' : FAKES[name];
      if (fake) return { type: 'sourceFile', filePath: here(fake) };
    }
    return (base ?? context.resolveRequest)(context, name, platform);
  };
  return config;
};
