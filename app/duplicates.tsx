// Duplicates (task 6.5). No mockup for this screen: built from the Original design system. Each group of
// look-alike photos suggests the best one (sharpest, then biggest); "Keep best" keeps it and only QUEUES
// the others in the Bin (deletion safety: nothing is deleted here).
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, ToastAndroid, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { Image } from '@/components/Image';
import { Text } from '@/components/Text';
import { recordDecision } from '@/db/queries/decisions';
import { findItemByPlatformId, upsertItem } from '@/db/queries/items';
import { decidedSet } from '@/services/decks';
import {
  duplicateGroups,
  onScoreProgress,
  scoringSupported,
  startScoring,
  type DuplicateGroup,
  type ScoredItem,
} from '@/services/photoScores';
import { formatBytes } from '@/utils/format';

// Reuse the item if this photo was already swiped elsewhere (keeps its stored path).
const itemIdOf = (p: ScoredItem) =>
  findItemByPlatformId('photo', p.platformId)?.id ??
  upsertItem({
    source: 'photo',
    platformId: p.platformId,
    path: p.uri,
    sizeBytes: p.sizeBytes,
    createdAt: new Date(p.createdAt),
    width: p.width,
    height: p.height,
  });

export default function DuplicatesScreen() {
  const { t } = useTranslation();
  const [groups, setGroups] = useState<DuplicateGroup[]>([]);
  const [progress, setProgress] = useState({ done: 0, total: 0, running: false });
  const reload = useCallback(() => setGroups(duplicateGroups(decidedSet())), []);

  useFocusEffect(
    useCallback(() => {
      reload();
      void startScoring();
    }, [reload]),
  );

  // New groups appear as scoring goes on (refresh every few batches, not on every one).
  useEffect(() => {
    let last = 0;
    return onScoreProgress((p) => {
      setProgress(p);
      if (!p.running || p.done - last >= 300) {
        last = p.done;
        reload();
      }
    });
  }, [reload]);

  const keep = (group: DuplicateGroup, keepId: string) => {
    let binned = 0;
    for (const p of group.photos) {
      const isKeeper = p.platformId === keepId;
      recordDecision(itemIdOf(p), isKeeper ? 'keep' : 'delete');
      if (!isKeeper) binned++;
    }
    ToastAndroid.show(t('dupes.binned', { count: binned }), ToastAndroid.SHORT);
    reload();
  };

  const scanning = progress.running || progress.done < progress.total;
  const header = (
    <View className="gap-4 pb-4">
      <View className="flex-row items-center gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('settings.back')}
          onPress={() => router.back()}
          className="h-12 w-12 items-center justify-center rounded-full border border-outline-variant/60 bg-surface shadow-sm active:scale-95">
          <Icon name="arrow_back" color="on-surface" mirrorInRTL />
        </Pressable>
        <Text className="flex-1 font-headline text-headline-lg text-on-background">{t('decks.duplicates')}</Text>
      </View>
      <Text className="font-body text-body-md text-on-surface-variant">{t('dupes.intro')}</Text>
      {!scoringSupported() ? (
        <Text className="font-body text-body-md text-delete">{t('notify.unavailable')}</Text>
      ) : (
        scanning && (
          <View className="gap-2 rounded-xl border border-outline-variant/50 bg-surface p-4">
            <Text className="font-label text-label-lg text-on-surface">
              {t('dupes.checking', { done: progress.done, total: progress.total })}
            </Text>
            <View className="h-2 overflow-hidden rounded-full bg-surface-container">
              <View
                className="h-full bg-keep"
                style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }}
              />
            </View>
          </View>
        )
      )}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-background">
      <FlatList
        data={groups}
        keyExtractor={(g) => g.photos.map((p) => p.platformId).join(',')}
        contentContainerClassName="gap-4 px-page-margin pb-8 pt-6"
        ListHeaderComponent={header}
        ListEmptyComponent={
          scanning ? undefined : (
            <View className="items-center gap-3 py-12">
              <Icon name="check" color="primary" size={40} />
              <Text className="text-center font-title text-title-md text-on-surface">{t('dupes.none')}</Text>
            </View>
          )
        }
        renderItem={({ item }) => <GroupCard group={item} onKeep={(id) => keep(item, id)} />}
      />
    </SafeAreaView>
  );
}

function GroupCard({ group, onKeep }: { group: DuplicateGroup; onKeep: (id: string) => void }) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState(group.best.platformId);
  const freed = group.photos.reduce((s, p) => s + (p.platformId === chosen ? 0 : p.sizeBytes), 0);
  return (
    <View className="gap-3 rounded-xl border border-outline-variant/50 bg-surface p-4 shadow-sm">
      <Text className="font-label text-label-sm text-on-surface-variant">
        {t('dupes.groupInfo', { count: group.photos.length })}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {group.photos.map((p) => {
          const active = p.platformId === chosen;
          return (
            <Pressable
              key={p.platformId}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              accessibilityLabel={t('dupes.choose')}
              onPress={() => setChosen(p.platformId)}
              className={`overflow-hidden rounded-lg border-2 ${active ? 'border-keep' : 'border-transparent'}`}>
              <Image source={{ uri: p.uri }} style={{ width: 96, height: 96 }} contentFit="cover" />
              {active && (
                <View className="absolute left-1 top-1 rounded-full bg-keep px-2 py-0.5">
                  <Text className="font-label text-label-sm text-on-keep">{t('dupes.keep')}</Text>
                </View>
              )}
              {p.platformId === group.best.platformId && (
                <View className="absolute bottom-1 right-1 rounded-full bg-surface/90 px-2 py-0.5">
                  <Text className="font-label text-label-sm text-primary">{t('dupes.best')}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => onKeep(chosen)}
        className="min-h-12 flex-row items-center justify-center gap-2 rounded-full bg-keep px-5 active:scale-95">
        <Icon name="check" color="on-keep" size={18} />
        <Text className="font-label text-label-lg text-on-keep">
          {t('dupes.keepOne', { count: group.photos.length - 1, size: formatBytes(freed) })}
        </Text>
      </Pressable>
    </View>
  );
}
