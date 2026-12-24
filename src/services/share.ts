// Share card (task 4.5): takes a picture of the off-screen card and opens the share sheet. The image only
// holds totals (size, counts, streak), never file names. Nothing is uploaded by the app itself.
import { requireOptionalNativeModule } from 'expo';
import type { RefObject } from 'react';
import { NativeModules, TurboModuleRegistry } from 'react-native';

import type { CardRef } from '@/components/ShareCard';

type ViewShot = typeof import('react-native-view-shot');
type Sharing = typeof import('expo-sharing');

const hasViewShot = !!(TurboModuleRegistry.get('RNViewShot') ?? NativeModules.RNViewShot);
const Shot: ViewShot | null = hasViewShot ? (require('react-native-view-shot') as ViewShot) : null;
const Share: Sharing | null =
  requireOptionalNativeModule('ExpoSharing') !== null ? (require('expo-sharing') as Sharing) : null;

export const shareAvailable = () => Shot !== null && Share !== null;

/** Story size 1080x1920. Returns false when sharing isn't possible on this phone/build. */
export async function shareCard(card: RefObject<CardRef | null>, dialogTitle: string): Promise<boolean> {
  if (!Shot || !Share || !card.current || !(await Share.isAvailableAsync())) return false;
  const uri = await Shot.captureRef(card, { format: 'png', quality: 1, width: 1080, height: 1920 });
  await Share.shareAsync(uri, { mimeType: 'image/png', dialogTitle, UTI: 'public.png' });
  return true;
}
