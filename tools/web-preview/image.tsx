// expo-image for the browser: Android media uris show the sample photos.
import { Image as ExpoImage, type ImageProps } from 'expo-image';

import { assetOfUri } from './library';

export function Image({ source, ...props }: ImageProps) {
  const s = source as { uri?: string } | number | undefined;
  const asset = s && typeof s === 'object' && s.uri ? assetOfUri(s.uri) : undefined;
  return <ExpoImage {...props} source={asset ? { uri: `/sample/${asset.picture}.jpg` } : source} />;
}
