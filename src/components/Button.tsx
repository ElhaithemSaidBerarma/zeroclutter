import type { ReactNode } from 'react';
import { Pressable } from 'react-native';

import { Text } from './Text';

type Props = {
  label: string;
  onPress: () => void;
  /** primary = Stitch `button-primary` (mint), secondary = `button-secondary` (grey). */
  variant?: 'primary' | 'secondary';
  /** Shown after the label (e.g. an arrow Icon). */
  trailing?: ReactNode;
  disabled?: boolean;
};

const STYLES = {
  primary: { box: 'bg-keep shadow-md', text: 'text-on-keep' },
  secondary: { box: 'bg-surface-container', text: 'text-on-surface' },
} as const;

/** Full-width pill button from the Original design (min 48px tall). */
export function Button({ label, onPress, variant = 'primary', trailing, disabled }: Props) {
  const style = STYLES[variant];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      className={`min-h-12 w-full flex-row items-center justify-center gap-2 rounded-full px-6 py-3.5 active:scale-95 active:opacity-90 ${style.box} ${
        disabled ? 'opacity-50' : ''
      }`}>
      <Text className={`font-label text-label-lg ${style.text}`}>{label}</Text>
      {trailing}
    </Pressable>
  );
}
