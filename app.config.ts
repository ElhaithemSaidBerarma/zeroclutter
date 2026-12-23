import type { ConfigContext, ExpoConfig } from 'expo/config';

// Decision D13: the app name lives here (and in i18n key `app.name`). Rename in one place.
// The app reads it at runtime via expo-constants (Constants.expoConfig.name).
// Name under the icon on the phone (launchers cut long names at ~12 characters).
const APP_NAME = 'ZeroClutter';
// Full title for the Play Store / App Store listing.
export const STORE_TITLE = 'ZeroClutter: Swipe Photo Cleaner';
// Internal Expo project slug, linked to the EAS project. Not shown to users; leave as is.
const APP_SLUG = 'swipeclean';
const APP_SCHEME = 'zeroclutter';
// Android package / iOS bundle id. Never change after the first store upload.
const APP_ID = 'com.madebyinfinite.zeroclutter';
const EAS_PROJECT_ID = '6daef560-6ad5-4995-af38-dc54ded77915';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: APP_NAME,
  slug: APP_SLUG,
  scheme: APP_SCHEME,
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  userInterfaceStyle: 'light',
  ios: {
    bundleIdentifier: APP_ID,
    supportsTablet: false,
  },
  android: {
    package: APP_ID,
    adaptiveIcon: {
      backgroundColor: '#FFFFFF',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-dev-client',
    // Audio deck previews only play sound: no microphone, no background playback (task 3.2).
    ['expo-audio', { microphonePermission: false, recordAudioAndroid: false, enableBackgroundPlayback: false }],
    [
      'expo-splash-screen',
      {
        backgroundColor: '#FFFFFF',
        image: './assets/images/splash-icon.png',
        imageWidth: 76,
      },
    ],
    [
      'expo-media-library',
      {
        photosPermission: `Allow ${APP_NAME} to show your photos and videos so you can sort them. Nothing leaves your phone.`,
        savePhotosPermission: `Allow ${APP_NAME} to move photos and videos you choose to delete into Recently Deleted.`,
        isAccessMediaLocationEnabled: false,
        granularPermissions: ['photo', 'video'],
      },
    ],
    'expo-video',
    'expo-image',
    'expo-sqlite',
    'expo-localization',
    'expo-font',
  ],
  owner: 'alfredsama23',
  extra: {
    eas: { projectId: EAS_PROJECT_ID },
  },
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
});
