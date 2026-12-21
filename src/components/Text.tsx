import { cssInterop } from 'nativewind';
import { Text as RNText, StyleSheet, type TextProps } from 'react-native';

import { useLanguage } from '@/i18n';

// Arabic letters are taller than Latin ones. With the design's Latin line heights
// (e.g. 14px text on an 18px line) Android draws Arabic off-center or clips it.
const ARABIC_LINE_HEIGHT = 1.6;

function ThemedText({ style, ...props }: TextProps) {
  const arabic = useLanguage() === 'ar';
  if (!arabic) return <RNText style={style} {...props} />;

  const flat = StyleSheet.flatten(style);
  const fontSize = flat?.fontSize;
  const minLineHeight = fontSize ? Math.round(fontSize * ARABIC_LINE_HEIGHT) : undefined;
  const fix = minLineHeight && (flat?.lineHeight ?? 0) < minLineHeight ? { lineHeight: minLineHeight } : null;

  return <RNText style={[style, fix]} {...props} />;
}

/**
 * Use this instead of react-native's Text in every screen.
 * Same props and classes; fixes Arabic line height automatically.
 */
export const Text = cssInterop(ThemedText, { className: 'style' });
