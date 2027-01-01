// Screens get the room a phone keeps for its status bar (32 dp).
import type { ComponentProps } from 'react';
import { View } from 'react-native';

export const STATUS_BAR = 32;

type Props = ComponentProps<typeof View> & { edges?: readonly string[] };
export function SafeAreaView({ edges, className, ...props }: Props) {
  const top = !edges || edges.includes('top');
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: top ? STATUS_BAR : 0 }}>
      <View {...props} className={className} />
    </View>
  );
}
export const useSafeAreaInsets = () => ({ top: STATUS_BAR, bottom: 0, left: 0, right: 0 });
