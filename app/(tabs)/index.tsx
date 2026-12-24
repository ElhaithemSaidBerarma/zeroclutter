import { Link, router, useFocusEffect, type Href } from 'expo-router';
import i18n from 'i18next';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, ToastAndroid, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { ProgressRing } from '@/components/ProgressRing';
import { Text } from '@/components/Text';
import { hasAllFilesAccess } from '@/services/files';
import { ONBOARDING_ROUTE } from '@/constants/routes';
import { countDecidedInRange, totalBytesFreed } from '@/db/queries/decks';
import { BUILT_IN_DECKS, cachedDeckStats, refreshDeckStats, type DeckDef, type DeckStats } from '@/services/decks';
import { countMedia, deckRange, getMediaAccess, monthKey, storageInfo } from '@/services/media';
import { devSetLeft, setPro } from '@/services/pro';
import { loadGarden } from '@/services/garden';
import { devAgeKeeps } from '@/db/queries/kept';
import { sendTestCrash } from '@/services/crash';
import { devTestNotification } from '@/services/notifications';
import { formatBytes, formatDateParts } from '@/utils/format';

// Links to unfinished or test screens. Only in development builds (__DEV__), never for testers.
const DEV_LINKS = [
  [ONBOARDING_ROUTE, 'screens.onboarding'],
  ['/permission', 'screens.permission'],
  [{ pathname: '/swipe/[deckId]', params: { deckId: 'unsure' } }, 'dev.swipeUnsure'],
  [{ pathname: '/swipe/[deckId]', params: { deckId: 'videos' } }, 'dev.swipeVideos'],
  ['/dev/theme', 'dev.openThemeScreen'],
  ['/dev/swipe-test', 'dev.swipeTest'],
  ['/dev/file-scan', 'dev.fileScan'],
] as const satisfies readonly (readonly [Href, string])[];

type ContinueDeck = { deckId: string; title: string; left: number };

/** This month if it still has photos to review, otherwise every photo. */
async function findContinueDeck(): Promise<ContinueDeck> {
  const now = Date.now();
  const monthId = `month:${monthKey(now)}`;
  const monthRange = deckRange(monthId) ?? {};
  const monthLeft = (await countMedia('photo', monthRange)) - countDecidedInRange('photo', monthRange);
  if (monthLeft > 0) {
    const title = formatDateParts(new Date(now), { month: 'long', year: 'numeric' });
    return { deckId: monthId, title, left: monthLeft };
  }
  const allLeft = (await countMedia('photo', {})) - countDecidedInRange('photo', {});
  return {
    deckId: 'all',
    title: i18n.t('home.allPhotos'),
    left: Math.max(allLeft, 0),
  };
}

// Home's deck row, in the design's order. Definitions and numbers come from the deck engine (task 2.3).
const HOME_DECKS = ['screenshots', 'big-videos', 'whatsapp', 'files', 'audio', 'duplicates']
  .map((id) => BUILT_IN_DECKS.find((d) => d.id === id))
  .filter((d): d is DeckDef => d !== undefined);

// Port of home (theme-1-original). The streak chip shows the garden streak (task 4.3).
export default function HomeScreen() {
  const { t } = useTranslation();
  const [streak, setStreak] = useState(0); // garden streak (task 4.3)
  useFocusEffect(useCallback(() => setStreak(loadGarden().streak), []));
  const [storage, setStorage] = useState(storageInfo);
  const [freed, setFreed] = useState(totalBytesFreed);
  const [deck, setDeck] = useState<ContinueDeck | null>(null);
  const [deckStats, setDeckStats] = useState<Record<string, DeckStats>>(cachedDeckStats);

  useFocusEffect(
    useCallback(() => {
      setStorage(storageInfo());
      setFreed(totalBytesFreed());
      findContinueDeck().then(setDeck, () => setDeck(null));
      setDeckStats(cachedDeckStats());
      // Prepare every deck in the background (lists, sizes, counts), so opening one is instant.
      // The row shows the same numbers as the Decks screen, updating as they come in.
      let unsubscribe: (() => void) | undefined;
      let active = true;
      getMediaAccess().then((access) => {
        if (active && (access === 'all' || access === 'limited')) unsubscribe = refreshDeckStats(setDeckStats, 120_000);
      });
      return () => {
        active = false;
        unsubscribe?.();
      };
    }, []),
  );

  const usedShare = storage.total > 0 ? storage.used / storage.total : 0;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-5 px-page-margin pb-6 pt-6">
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-row items-center gap-2.5">
            <View className="h-10 w-10 items-center justify-center rounded-full bg-keep shadow-sm">
              <Icon name="auto_awesome" color="on-keep" />
            </View>
            <Text className="font-headline text-headline-md text-on-background">{t('app.name')}</Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.streak')}
              onPress={() => router.navigate('/garden')}
              className="min-h-12 flex-row items-center gap-1.5 rounded-full bg-unsure-container px-3.5 py-2 shadow-sm active:scale-95">
              <Icon name="local_fire_department" color="on-unsure-container" size={20} />
              <Text className="font-label text-label-lg text-on-unsure-container">{streak}</Text>
            </Pressable>
            <Link href="/stats" asChild>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('screens.stats')}
                className="h-12 w-12 items-center justify-center rounded-full border border-outline-variant/60 bg-surface shadow-sm">
                <Icon name="bar_chart" color="on-surface" />
              </Pressable>
            </Link>
            <Link href="/settings" asChild>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.settings')}
                className="h-12 w-12 items-center justify-center rounded-full border border-outline-variant/60 bg-surface shadow-sm">
                <Icon name="settings" color="on-surface" />
              </Pressable>
            </Link>
          </View>
        </View>

        <View className="items-center gap-4 rounded-xl border border-outline-variant/50 bg-surface p-5 shadow-md">
          <ProgressRing progress={usedShare} size={176} stroke={14}>
            <Text className="w-full text-center font-label text-label-sm text-on-surface-variant">
              {t('home.youFreed')}
            </Text>
            {/* Full width + text-center: Android sometimes measured the big number too narrow and it sat left. */}
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              className="w-full text-center font-display text-display-lg-mobile text-on-surface">
              {formatBytes(freed)}
            </Text>
            <Text className="w-full text-center font-label text-label-sm text-primary">
              {t('home.free', { size: formatBytes(storage.available) })}
            </Text>
          </ProgressRing>
          <View className="w-full flex-row gap-3 pt-1">
            <StorageTile label={t('home.used')} value={formatBytes(storage.used)} />
            <StorageTile label={t('home.available')} value={formatBytes(storage.available)} />
          </View>
        </View>

        {deck && (
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/swipe/[deckId]',
                params: { deckId: deck.deckId },
              })
            }
            className="flex-row items-center justify-between gap-4 rounded-xl border border-outline-variant/50 bg-surface p-5 shadow-md active:scale-95">
            <View className="flex-1 flex-row items-center gap-3.5">
              <View className="h-12 w-12 items-center justify-center rounded-full bg-keep">
                <Icon name="swipe" color="on-keep" />
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="font-label text-label-sm text-primary">{t('home.continue')}</Text>
                <Text className="font-title text-title-lg text-on-surface">{deck.title}</Text>
                <Text className="font-body text-body-md text-on-surface-variant">
                  {t('home.left', { count: deck.left })}
                </Text>
              </View>
            </View>
            <View className="h-12 w-12 items-center justify-center rounded-full bg-surface-container">
              <Icon name="arrow_forward" color="on-surface" mirrorInRTL />
            </View>
          </Pressable>
        )}

        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="font-title text-title-lg text-on-background">{t('home.smartDecks')}</Text>
            <Link href="/decks" asChild>
              <Pressable className="min-h-12 justify-center px-2">
                <Text className="font-label text-label-lg text-primary">{t('home.seeAll')}</Text>
              </Pressable>
            </Link>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="-mx-page-margin"
            contentContainerClassName="gap-3 px-page-margin pb-2">
            {HOME_DECKS.map((d) => (
              <HomeDeckCard key={d.id} deck={d} stats={deckStats[d.id]} />
            ))}
          </ScrollView>
        </View>

        {__DEV__ && (
          <View className="gap-gutter-sm pt-2">
            <Text className="font-label text-label-sm uppercase text-on-surface-variant">{t('home.devTools')}</Text>
            {DEV_LINKS.map(([href, label]) => (
              <Link key={label} href={href} asChild>
                <Pressable className="min-h-12 justify-center rounded-xl border border-outline-variant bg-surface px-gutter-lg">
                  <Text className="font-title text-title-md text-on-surface">{t(label)}</Text>
                </Pressable>
              </Link>
            ))}
            {/* Task 4.1 test switches: no store account yet, so Pro and the limit are set by hand. */}
            {(
              [
                ['dev.proOn', () => setPro(true)],
                ['dev.proOff', () => setPro(false)],
                ['dev.leave1', () => devSetLeft(1)],
                ['dev.ageKeeps', () => devAgeKeeps(62)],
                ['dev.testNotif', () => void devTestNotification()],
                ['dev.testCrash', () => sendTestCrash()],
              ] as const
            ).map(([label, action]) => (
              <Pressable
                key={label}
                onPress={() => {
                  action();
                  ToastAndroid.show(t(label), ToastAndroid.SHORT);
                }}
                className="min-h-12 justify-center rounded-xl border border-outline-variant bg-surface px-gutter-lg">
                <Text className="font-title text-title-md text-on-surface">{t(label)}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function StorageTile({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 gap-0.5 rounded-lg bg-surface-container p-3">
      <Text className="font-label text-label-sm text-on-surface-variant">{label}</Text>
      <Text className="font-title text-title-md text-on-surface">{value}</Text>
    </View>
  );
}

function HomeDeckCard({ deck, stats }: { deck: DeckDef; stats?: DeckStats }) {
  const { t } = useTranslation();
  const onPress =
    deck.kind === 'pro'
      ? () => router.push('/paywall' as Href)
      : deck.kind === 'media' || deck.kind === 'unsure' || deck.kind === 'files'
        ? () =>
            router.push({
              pathname: '/swipe/[deckId]',
              params: { deckId: deck.id },
            })
        : undefined;
  const subtitle =
    deck.kind === 'soon' || deck.kind === 'pro'
      ? t('decks.soon')
      : stats
        ? formatBytes(stats.bytes)
        : deck.kind === 'files' && !hasAllFilesAccess()
          ? t('decks.allowFiles')
          : t('decks.counting');
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      className={`w-40 gap-3 rounded-xl border border-outline-variant/50 bg-surface p-4 shadow-sm active:scale-95 ${onPress ? '' : 'opacity-60'}`}>
      <View className="flex-row items-center justify-between">
        <View className={`h-10 w-10 items-center justify-center rounded-full ${deck.tint}`}>
          <Icon name={deck.icon} color={deck.iconColor} />
        </View>
        {deck.kind === 'pro' && (
          <View className="rounded-full bg-unsure px-2 py-0.5">
            <Text className="font-label text-label-sm text-on-unsure">{t('home.pro')}</Text>
          </View>
        )}
      </View>
      <View>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          className="font-title text-title-md text-on-surface">
          {t(deck.label)}
        </Text>
        <Text className="font-body text-body-md text-on-surface-variant">{subtitle}</Text>
      </View>
    </Pressable>
  );
}
