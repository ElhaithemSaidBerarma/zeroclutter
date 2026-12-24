// "Rate app" (task 4.5): Google's in-app review card when possible, else the Play Store page.
import { requireOptionalNativeModule } from 'expo';
import { Linking } from 'react-native';

import { PLAY_STORE_URL } from '@/constants/links';

type StoreReview = typeof import('expo-store-review');
const Review: StoreReview | null =
  requireOptionalNativeModule('ExpoStoreReview') !== null ? (require('expo-store-review') as StoreReview) : null;

export async function rateApp() {
  try {
    if (Review && (await Review.hasAction()) && (await Review.isAvailableAsync())) {
      await Review.requestReview();
      return;
    }
  } catch {
    // fall through to the store page
  }
  await Linking.openURL(PLAY_STORE_URL).catch(() => {});
}
