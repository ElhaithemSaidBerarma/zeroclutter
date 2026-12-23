import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SwipeDeck, type SwipeDecision } from '@/components/SwipeDeck';
import { Text } from '@/components/Text';
import { isLeftHanded, setLeftHanded } from '@/db/queries/settings';

// Temporary screen for task 1.2: 100 fake cards to check the deck stays smooth. Removed with the dev menu.
const CARDS = Array.from({ length: 100 }, (_, i) => i + 1);
const TINTS = ['bg-primary-container', 'bg-sky', 'bg-lavender', 'bg-unsure-container', 'bg-delete-container'] as const;

export default function SwipeTestScreen() {
  const { t } = useTranslation();
  const [run, setRun] = useState(0);
  const [counts, setCounts] = useState({ keep: 0, delete: 0, unsure: 0 });
  const [leftHanded, setLeft] = useState(isLeftHanded);

  const onDecision = useCallback((_: number, d: SwipeDecision) => setCounts((c) => ({ ...c, [d]: c[d] + 1 })), []);
  const restart = () => {
    setCounts({ keep: 0, delete: 0, unsure: 0 });
    setRun((r) => r + 1);
  };
  const toggleLeft = () => {
    setLeftHanded(!leftHanded);
    setLeft(!leftHanded);
  };
  const decided = counts.keep + counts.delete + counts.unsure;

  return (
    <SafeAreaView className="flex-1 bg-background px-page-margin py-5">
      <View className="mb-4 flex-row items-center justify-between gap-2">
        <Pressable
          onPress={toggleLeft}
          className={`min-h-12 justify-center rounded-full border border-outline-variant px-4 ${leftHanded ? 'bg-keep' : 'bg-surface'}`}>
          <Text className={`font-label text-label-lg ${leftHanded ? 'text-on-keep' : 'text-on-surface'}`}>{t('dev.leftHanded')}</Text>
        </Pressable>
        <View className="rounded-full border border-outline-variant/60 bg-surface px-4 py-2 shadow-sm">
          <Text className="font-label text-label-lg text-on-surface">{`${Math.min(decided + 1, 100)} / 100`}</Text>
        </View>
        <Pressable onPress={restart} className="min-h-12 justify-center rounded-full border border-outline-variant bg-surface px-4">
          <Text className="font-label text-label-lg text-on-surface">{t('dev.restart')}</Text>
        </Pressable>
      </View>
      <Text className="mb-3 text-center font-body text-body-md text-on-surface-variant">{t('dev.decisions', counts)}</Text>
      <SwipeDeck
        key={`${run}-${leftHanded}`}
        items={CARDS}
        getKey={(n) => n}
        leftHanded={leftHanded}
        onDecision={onDecision}
        renderCard={(n) => (
          <View className={`flex-1 items-center justify-center ${TINTS[n % TINTS.length]}`}>
            <Text className="font-display text-display-lg text-on-surface">{n}</Text>
            <Text className="font-label text-label-lg text-on-surface-variant">{t('dev.testCard', { n })}</Text>
          </View>
        )}
        empty={<Text className="font-title text-title-lg text-on-background">{t('dev.allDone')}</Text>}
      />
    </SafeAreaView>
  );
}
