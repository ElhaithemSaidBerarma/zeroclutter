import type { ReactNode } from 'react';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from './Text';

/** Temporary screen body (task 0.5): just the title. Each screen is ported from Stitch later. */
export function ScreenPlaceholder({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-gutter-xl px-page-margin py-gutter-xl">
        <Text className="font-headline text-headline-lg text-on-background">{title}</Text>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
