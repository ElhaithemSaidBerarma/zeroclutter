import { Image } from 'expo-image';
import { cssInterop } from 'nativewind';

// expo-image ignores `className` unless NativeWind is told to map it to `style`.
// Always import Image from here, not from 'expo-image'.
cssInterop(Image, { className: 'style' });

export { Image };
