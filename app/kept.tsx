// Kept items (task 4.8, owner 2026-12-23). Not in Stitch: same grid and tiles as review_bin.
// Tap an item: "Review again" (back into its deck) or "Move to Bin". Hold it to see it full screen.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FileTile } from '@/components/FileTile';
import { Icon } from '@/components/Icon';
import { Image } from '@/components/Image';
import { useViewer } from '@/components/PhotoViewer';
import { Text } from '@/components/Text';
import { recordDecision } from '@/db/queries/decisions';
import { getKeptItems, reviewAgain, type KeptItem } from '@/db/queries/kept';
import { formatBytes } from '@/utils/format';

type Filter = 'all' | KeptItem['source'];
const FILTERS: Filter[] = ['all', 'photo', 'video', 'file'];

export default function KeptScreen() {
  const { t } = useTranslation();
  const [all, setAll] = useState<KeptItem[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const { open, viewer } = useViewer();

  const reload = useCallback(() => setAll(getKeptItems()), []);
  useFocusEffect(reload);

  const shown = useMemo(() => (filter === 'all' ? all : all.filter((i) => i.source === filter)), [all, filter]);
  const bytes = shown.reduce((sum, i) => sum + i.sizeBytes, 0);

  const ask = (item: KeptItem) =>
    Alert.alert(t('kept.askTitle'), t('kept.askBody'), [
      { text: t('kept.cancel'), style: 'cancel' },
      {
        text: t('kept.reviewAgain'),
        onPress: () => {
          reviewAgain(item.id);
          reload();
        },
      },
      {
        text: t('kept.moveToBin'),
        style: 'destructive',
        onPress: () => {
          recordDecision(item.id, 'delete');
          reload();
        },
      },
    ]);

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="gap-3 px-page-margin pb-3 pt-6">
        <View className="flex-row items-center gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('settings.back')}
            onPress={() => router.back()}
            className="h-12 w-12 items-center justify-center rounded-full border border-outline-variant/60 bg-surface shadow-sm active:scale-95">
            <Icon name="arrow_back" color="on-surface" mirrorInRTL />
          </Pressable>
          <View className="flex-1">
            <Text numberOfLines={1} className="font-headline text-headline-lg text-on-background">
              {t('kept.title')}
            </Text>
            <Text className="font-label text-label-sm text-on-surface-variant">
              {t('kept.summary', { count: shown.length, size: formatBytes(bytes) })}
            </Text>
            {shown.length > 0 && (
              <Text className="font-body text-label-sm text-on-surface-variant">{t('viewer.hint')}</Text>
            )}
          </View>
        </View>
        <View accessibilityRole="tablist" className="flex-row flex-wrap gap-2">
          {FILTERS.map((f) => {
            const active = f === filter;
            return (
              <Pressable
                key={f}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setFilter(f)}
                className={`min-h-10 justify-center rounded-full border px-4 ${
                  active ? 'border-keep bg-keep' : 'border-outline-variant bg-surface'
                }`}>
                <Text className={`font-label text-label-lg ${active ? 'text-on-keep' : 'text-on-surface-variant'}`}>
                  {t(`kept.filter.${f}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {shown.length === 0 ? (
        <View className="flex-1 items-center justify-center gap-2 px-page-margin">
          <Icon name="favorite" color="keep" size={40} />
          <Text className="text-center font-headline text-headline-md text-on-background">{t('kept.emptyTitle')}</Text>
          <Text className="text-center font-body text-body-lg text-on-surface-variant">{t('kept.emptyBody')}</Text>
        </View>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(i) => String(i.id)}
          numColumns={3}
          className="flex-1"
          contentContainerClassName="gap-2.5 px-page-margin pb-6"
          columnWrapperClassName="gap-2.5"
          renderItem={({ item }) => (
            <Tile
              item={item}
              onPress={() => ask(item)}
              onLongPress={() => item.path && open({ source: item.source, uri: item.path })}
            />
          )}
        />
      )}
      {viewer}
    </SafeAreaView>
  );
}

function Tile({ item, onPress, onLongPress }: { item: KeptItem; onPress: () => void; onLongPress: () => void }) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('kept.askTitle')}
      accessibilityHint={t('viewer.hint')}
      onPress={onPress}
      onLongPress={onLongPress}
      className="aspect-square overflow-hidden rounded-lg border border-outline-variant/50 bg-surface shadow-sm active:opacity-80"
      style={{ width: '31.5%' }}>
      {item.source === 'file' ? (
        <FileTile path={item.path ?? ''} />
      ) : (
        !!item.path && (
          <Image
            source={{ uri: item.path }}
            contentFit="cover"
            transition={0}
            style={{ width: '100%', height: '100%' }}
          />
        )
      )}
      <View className="absolute right-1.5 top-1.5 h-6 w-6 items-center justify-center rounded-full bg-keep shadow-sm">
        <Icon name="favorite" color="on-keep" size={14} />
      </View>
      {item.sizeBytes > 0 && (
        <View className="absolute bottom-1.5 left-1.5 rounded-full bg-on-surface/80 px-2 py-0.5">
          <Text className="font-label text-label-sm text-surface">{formatBytes(item.sizeBytes)}</Text>
        </View>
      )}
    </Pressable>
  );
}
