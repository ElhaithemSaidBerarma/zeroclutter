// Duplicates (task 6.5). No mockup for this screen: built from the Original design system. Each group of
// look-alike photos suggests keeping the best one (sharpest, then biggest); the user taps photos to choose
// which ones go to the Bin (owner, 2026-12-29) and holds one to see it full screen (2027-01-01). Binned photos are only QUEUED (deletion safety).
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, Pressable, ToastAndroid, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { Image } from '@/components/Image';
import { useViewer, type ViewerItem } from '@/components/PhotoViewer';
import { Text } from '@/components/Text';
import { recordDecision } from '@/db/queries/decisions';
import { findItemByPlatformId, upsertItem } from '@/db/queries/items';
import { decidedSet } from '@/services/decks';
import {
  duplicateGroupsAsync,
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
  const [groups, setGroups] = useState<DuplicateGroup[] | null>(null);
  const { open, viewer } = useViewer();
  const [progress, setProgress] = useState({ done: 0, total: 0, running: false });
  // The screen draws first; the groups come right after (building them can take a moment).
  const reload = useCallback(() => {
    void duplicateGroupsAsync(decidedSet()).then(setGroups);
  }, []);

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
      if ((!p.running && p.done !== last) || p.done - last >= 500) {
        last = p.done;
        // Nothing shown yet: keep "loading" until the new groups are in, not "none found".
        setGroups((list) => (list?.length ? list : null));
        reload();
      }
    });
  }, [reload]);

  const apply = (group: DuplicateGroup, toBin: Set<string>) => {
    for (const p of group.photos) recordDecision(itemIdOf(p), toBin.has(p.platformId) ? 'delete' : 'keep');
    ToastAndroid.show(toBin.size ? t('dupes.binned', { count: toBin.size }) : t('dupes.keptAll'), ToastAndroid.SHORT);
    // The handled group leaves the list at once; no need to rebuild every group.
    setGroups((list) => list?.filter((g) => g !== group) ?? null);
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
      {groups === null && (
        <View className="flex-row items-center gap-3 py-2">
          <ActivityIndicator />
          <Text className="font-body text-body-md text-on-surface-variant">{t('dupes.loading')}</Text>
        </View>
      )}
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
        data={groups ?? []}
        keyExtractor={(g) => g.photos.map((p) => p.platformId).join(',')}
        contentContainerClassName="gap-4 px-page-margin pb-8 pt-6"
        ListHeaderComponent={header}
        ListEmptyComponent={
          scanning || groups === null ? undefined : (
            <View className="items-center gap-3 py-12">
              <Icon name="check" color="primary" size={40} />
              <Text className="text-center font-title text-title-md text-on-surface">{t('dupes.none')}</Text>
            </View>
          )
        }
        renderItem={({ item }) => <GroupCard group={item} onApply={(toBin) => apply(item, toBin)} onView={open} />}
      />
      {viewer}
    </SafeAreaView>
  );
}

function GroupCard({
  group,
  onApply,
  onView,
}: {
  group: DuplicateGroup;
  onApply: (toBin: Set<string>) => void;
  onView: (item: ViewerItem) => void;
}) {
  const { t } = useTranslation();
  // Suggested: keep the best one, bin the others. Each tap switches a photo between Keep and Bin.
  const [toBin, setToBin] = useState(
    () => new Set(group.photos.filter((p) => p !== group.best).map((p) => p.platformId)),
  );
  const toggle = (id: string) =>
    setToBin((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const freed = group.photos.reduce((s, p) => s + (toBin.has(p.platformId) ? p.sizeBytes : 0), 0);
  const allBinned = toBin.size === group.photos.length;
  return (
    <View className="gap-3 rounded-xl border border-outline-variant/50 bg-surface p-4 shadow-sm">
      <View className="gap-0.5">
        <Text className="font-label text-label-sm text-on-surface-variant">
          {t('dupes.groupInfo', { count: group.photos.length })}
        </Text>
        <Text className="font-body text-label-sm text-on-surface-variant">{t('dupes.tapHint')}</Text>
      </View>
      <View className="flex-row flex-wrap gap-2">
        {group.photos.map((p) => {
          const binned = toBin.has(p.platformId);
          return (
            <Pressable
              key={p.platformId}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: binned }}
              accessibilityLabel={binned ? t('dupes.bin') : t('dupes.keep')}
              accessibilityHint={t('viewer.hint')}
              onPress={() => toggle(p.platformId)}
              onLongPress={() => onView({ source: 'photo', uri: p.uri })}
              className={`overflow-hidden rounded-lg border-2 ${binned ? 'border-delete' : 'border-keep'}`}>
              <Image
                source={{ uri: p.uri }}
                style={{ width: 96, height: 96, opacity: binned ? 0.55 : 1 }}
                contentFit="cover"
              />
              <View
                className={`absolute left-1 top-1 flex-row items-center gap-0.5 rounded-full px-2 py-0.5 ${
                  binned ? 'bg-delete' : 'bg-keep'
                }`}>
                <Icon name={binned ? 'delete' : 'check'} color={binned ? 'on-delete' : 'on-keep'} size={12} />
                <Text className={`font-label text-label-sm ${binned ? 'text-on-delete' : 'text-on-keep'}`}>
                  {binned ? t('dupes.bin') : t('dupes.keep')}
                </Text>
              </View>
              {p === group.best && (
                <View className="absolute bottom-1 right-1 rounded-full bg-surface/90 px-2 py-0.5">
                  <Text className="font-label text-label-sm text-primary">{t('dupes.best')}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      {allBinned && <Text className="font-body text-label-sm text-delete">{t('dupes.allBinned')}</Text>}
      <Pressable
        accessibilityRole="button"
        onPress={() => onApply(toBin)}
        className={`min-h-12 flex-row items-center justify-center gap-2 rounded-full px-5 active:scale-95 ${
          toBin.size ? 'bg-delete' : 'bg-keep'
        }`}>
        <Icon name={toBin.size ? 'delete' : 'check'} color={toBin.size ? 'on-delete' : 'on-keep'} size={18} />
        <Text className={`font-label text-label-lg ${toBin.size ? 'text-on-delete' : 'text-on-keep'}`}>
          {toBin.size ? t('dupes.binSelected', { count: toBin.size, size: formatBytes(freed) }) : t('dupes.keepAll')}
        </Text>
      </Pressable>
    </View>
  );
}
