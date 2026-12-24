// Garden v2 (task 6.7): the whole grove, every grown and dried tree. No mockup: built from the
// Original design system, same tree cards as the Garden screen.
import { router } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';
import Animated, { FadeInUp, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { grove } from '@/db/queries/streak';
import { formatDateParts } from '@/utils/format';

export default function GroveScreen() {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const trees = useMemo(() => grove().reverse(), []); // newest first
  const grown = trees.filter((tr) => tr.status === 'grown').length;

  return (
    <SafeAreaView className="flex-1 bg-background">
      <FlatList
        data={trees}
        numColumns={3}
        keyExtractor={(tr) => String(tr.id)}
        columnWrapperClassName="gap-3"
        contentContainerClassName="gap-3 px-page-margin pb-8 pt-6"
        ListHeaderComponent={
          <View className="gap-4 pb-2">
            <View className="flex-row items-center gap-3">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('settings.back')}
                onPress={() => router.back()}
                className="h-12 w-12 items-center justify-center rounded-full border border-outline-variant/60 bg-surface shadow-sm active:scale-95">
                <Icon name="arrow_back" color="on-surface" mirrorInRTL />
              </Pressable>
              <Text className="flex-1 font-headline text-headline-lg text-on-background">{t('garden.groveTitle')}</Text>
            </View>
            <Text className="font-body text-body-md text-on-surface-variant">{t('garden.groveIntro')}</Text>
            <View className="flex-row gap-2">
              <View className="rounded-full bg-primary-container px-3.5 py-1">
                <Text className="font-label text-label-sm text-on-primary-container">
                  {t('garden.groveGrown', { count: grown })}
                </Text>
              </View>
              <View className="rounded-full bg-surface-container px-3.5 py-1">
                <Text className="font-label text-label-sm text-on-surface-variant">
                  {t('garden.groveDried', { count: trees.length - grown })}
                </Text>
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          <Text className="font-body text-body-md text-on-surface-variant">{t('garden.groveEmpty')}</Text>
        }
        renderItem={({ item, index }) => {
          const ok = item.status === 'grown';
          return (
            <Animated.View
              entering={reduceMotion ? undefined : FadeInUp.delay(Math.min(index, 12) * 40)}
              className="flex-1 items-center gap-2 rounded-xl border border-outline-variant/50 bg-surface p-3 shadow-sm">
              <View
                className={`h-12 w-12 items-center justify-center rounded-full ${
                  ok ? 'bg-primary-container' : 'bg-surface-container'
                }`}>
                <Icon
                  name={ok ? 'park' : 'deceased'}
                  color={ok ? 'on-primary-container' : 'on-surface-variant'}
                  size={28}
                />
              </View>
              <Text className="font-label text-label-sm text-on-surface-variant">
                {item.endedAt ? formatDateParts(item.endedAt, { day: '2-digit', month: 'short', year: '2-digit' }) : ''}
              </Text>
            </Animated.View>
          );
        }}
      />
    </SafeAreaView>
  );
}
