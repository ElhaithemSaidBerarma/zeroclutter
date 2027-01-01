// In a browser SQLite runs in a worker that must be loaded before the app opens its database.
import { openDatabaseAsync } from 'expo-sqlite';
import { cssInterop } from 'nativewind';
import Animated from 'react-native-reanimated';

cssInterop(Animated.View, { className: 'style' }); // done automatically on phones

// Hide developer-only text on the screens.
(globalThis as { __DEV__?: boolean }).__DEV__ = false;

void openDatabaseAsync('warm-up.db').then(() => require('expo-router/entry'));
