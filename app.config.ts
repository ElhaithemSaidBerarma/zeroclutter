import type { ConfigContext, ExpoConfig } from 'expo/config';
import { withGradleProperties, type ConfigPlugin } from 'expo/config-plugins';

// The EAS Gradle daemon was killed while compiling native code: cap memory and
// parallel workers so Gradle + the Kotlin daemon fit the 15 GB build machine (2026-12-23). Skia was
// removed on 2026-12-24 (its C++ compile ran the free builder out of memory twice).
const withBuildMemory: ConfigPlugin = (config) =>
  withGradleProperties(config, (c) => {
    const set = (key: string, value: string) => {
      c.modResults = c.modResults.filter((item) => !(item.type === 'property' && item.key === key));
      c.modResults.push({ type: 'property', key, value });
    };
    set('org.gradle.jvmargs', '-Xmx4g -XX:MaxMetaspaceSize=1g -XX:+HeapDumpOnOutOfMemoryError');
    set('kotlin.daemon.jvmargs', '-Xmx2g');
    set('org.gradle.workers.max', '2');
    set('org.gradle.parallel', 'false');
    return c;
  });

// AdMob app ids (task 4.2). Google's public TEST ids until the owner has an AdMob account; swap here.
const ADMOB_ANDROID_APP_ID = 'ca-app-pub-3940256099942544~3347511713';
const ADMOB_IOS_APP_ID = 'ca-app-pub-3940256099942544~1458002511';

// Decision D13: the app name lives here (and in i18n key `app.name`). Rename in one place.
// The app reads it at runtime via expo-constants (Constants.expoConfig.name).
// Name under the icon on the phone (launchers cut long names at ~12 characters).
const APP_NAME = 'ZeroClutter';
// Full title for the Play Store / App Store listing.
export const STORE_TITLE = 'ZeroClutter – Swipe Cleaner'; // 27 chars, Play max 30 (owner, 2026-12-24)
// Internal Expo project slug, linked to the EAS project. Not shown to users; leave as is.
const APP_SLUG = 'swipeclean';
const APP_SCHEME = 'zeroclutter';
// Android package / iOS bundle id. Never change after the first store upload.
const APP_ID = 'com.madebyinfinite.zeroclutter';
const EAS_PROJECT_ID = '6daef560-6ad5-4995-af38-dc54ded77915';

export default ({ config }: ConfigContext): ExpoConfig =>
  withBuildMemory({
    ...config,
    name: APP_NAME,
    slug: APP_SLUG,
    scheme: APP_SCHEME,
    version: '1.0.0',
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
        backgroundColor: '#16A15C',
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
      // Rewarded ads only (task 4.2), test ids for now.
      ['react-native-google-mobile-ads', { androidAppId: ADMOB_ANDROID_APP_ID, iosAppId: ADMOB_IOS_APP_ID }],
      // Local notifications only (task 4.4, D11). Icon = white silhouette; colour = Original primary.
      ['expo-notifications', { icon: './assets/images/notification-icon.png', color: '#007A50' }],
      'expo-background-task',
      'expo-sharing',
      // Crash reports (task 4.6). Source-map upload is off until the owner has a Sentry project (needs an
      // auth token); the DSN is set in JS later, no rebuild needed.
      ['@sentry/react-native', { disableAutoUpload: true }],
      [
        'expo-splash-screen',
        {
          backgroundColor: '#F7F8FA', // theme background, so the opening screen follows without a jump
          image: './assets/images/splash-icon.png',
          imageWidth: 120,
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
