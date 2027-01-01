import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { hasAllFilesAccess } from '@/services/files';
import {
  BUILT_IN_DECKS,
  cachedDeckStats,
  cachedMonths,
  monthLabel,
  refreshDeckStats,
  refreshScoredDecks,
  type DeckDef,
  type DeckStats,
  type MonthDeck,
} from '@/services/decks';
import { formatBytes } from '@/utils/format';
import { deckOpen, deckPress } from '@/services/deckNav';
import { startScoring } from '@/services/photoScores';
import { isPro, useIsPro } from '@/services/pro';

const PAYWALL = '/paywall' as Href;

const openDeck = (deckId: string) => router.push({ pathname: '/swipe/[deckId]', params: { deckId } });

// Port of decks (theme-1-original), plus All photos, Unsure and a By month list (task 2.2).
export default function DecksScreen() {
  const { t } = useTranslation();
  const [stats, setStats] = useState<Record<string, DeckStats>>(cachedDeckStats);
  const [months, setMonths] = useState<MonthDeck[]>(cachedMonths);

  // Cached numbers show at once; fresh ones replace them deck by deck (or come from the warm-up
  // that started when the app opened).
  useFocusEffect(
    useCallback(() => {
      setStats(cachedDeckStats());
      setMonths(cachedMonths());
      if (isPro()) {
        // Duplicates / Blurry decks (tasks 6.5 / 6.6): their numbers now, and again when every photo is checked.
        void refreshScoredDecks();
        void startScoring().then(refreshScoredDecks);
      }
      return refreshDeckStats((nextStats, nextMonths) => {
        setStats(nextStats);
        if (nextMonths) setMonths(nextMonths);
      }, 120_000);
    }, []),
  );

  const grid = BUILT_IN_DECKS.filter((d) => !d.wide);
  const wide = BUILT_IN_DECKS.filter((d) => d.wide);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-5 px-page-margin pb-6 pt-6">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-1 gap-0.5">
            <Text className="font-headline text-headline-lg text-on-background">{t('decks.title')}</Text>
            <Text className="font-body text-body-md text-on-surface-variant">{t('decks.subtitle')}</Text>
          </View>
          <Pressable
            onPress={() => router.push(PAYWALL)}
            className="min-h-10 flex-row items-center gap-1 rounded-full bg-unsure px-3.5 py-1.5 shadow-sm">
            <Icon name="workspace_premium" color="on-unsure" size={18} />
            <Text className="font-label text-label-sm text-on-unsure">{t('decks.pro')}</Text>
          </Pressable>
        </View>

        <View className="flex-row flex-wrap justify-between gap-y-3.5">
          {grid.map((deck) => (
            <DeckCard key={deck.id} deck={deck} stats={stats[deck.id]} />
          ))}
        </View>
        {wide.map((deck) => (
          <WideDeckCard key={deck.id} deck={deck} stats={stats[deck.id]} />
        ))}

        {months.length > 0 && (
          <View className="gap-3">
            <Text className="font-title text-title-lg text-on-background">{t('decks.byMonth')}</Text>
            <View className="overflow-hidden rounded-xl border border-outline-variant/50 bg-surface shadow-sm">
              {months.map((m, i) => (
                <Pressable
                  key={m.id}
                  onPress={() => openDeck(m.id)}
                  className={`min-h-14 flex-row items-center gap-3 px-4 py-3 active:bg-surface-container ${
                    i > 0 ? 'border-t border-outline-variant/50' : ''
                  }`}>
                  <Icon name="calendar_month" color="primary" />
                  <Text className="flex-1 font-title text-title-md text-on-surface">{monthLabel(m.key)}</Text>
                  <Text className="font-body text-body-md text-on-surface-variant">
                    {t('decks.monthCount', { count: m.count })}
                  </Text>
                  <Icon name="arrow_forward" color="on-surface-variant" size={20} mirrorInRTL />
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// Files: the swipe screen sends to the access explanation first when needed. Pro decks: tasks 6.5 / 6.6.
const useDeckPress = (deck: DeckDef) => deckPress(deck, useIsPro());

function Subtitle({ deck, stats }: { deck: DeckDef; stats?: DeckStats }) {
  const { t } = useTranslation();
  const pro = useIsPro();
  const text = !deckOpen(deck, pro)
    ? t(deck.kind === 'pro' ? 'decks.unlock' : 'decks.soon')
    : stats
      ? t('decks.itemsSize', { count: stats.count, size: formatBytes(stats.bytes) })
      : deck.kind === 'files' && !hasAllFilesAccess()
        ? t('decks.allowFiles')
        : t(deck.id === 'duplicates' ? 'decks.tapToCheck' : 'decks.counting');
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.75}
      className="font-body text-body-md text-on-surface-variant">
      {text}
    </Text>
  );
}

/** The lock disappears once Pro is on. */
function ProBadge() {
  const { t } = useTranslation();
  const pro = useIsPro();
  return (
    <View className="flex-row items-center gap-1 rounded-full bg-unsure px-2.5 py-0.5">
      {!pro && <Icon name="lock" color="on-unsure" size={12} />}
      <Text className="font-label text-label-sm text-on-unsure">{t('decks.pro')}</Text>
    </View>
  );
}

function DeckCard({ deck, stats }: { deck: DeckDef; stats?: DeckStats }) {
  const { t } = useTranslation();
  const onPress = useDeckPress(deck);
  const progress = stats && stats.count > 0 ? stats.reviewed / stats.count : 0;
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      style={{ width: '48%' }}
      className={`justify-between gap-3 rounded-xl border border-outline-variant/50 bg-surface p-4 shadow-md active:scale-95 ${
        onPress ? '' : 'opacity-60'
      }`}>
      <View className="flex-row items-center justify-between">
        <View className={`h-11 w-11 items-center justify-center rounded-full ${deck.tint}`}>
          <Icon name={deck.icon} color={deck.iconColor} />
        </View>
        {deck.kind === 'pro' && <ProBadge />}
      </View>
      <View className="gap-0.5">
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          className="font-title text-title-md text-on-surface">
          {t(deck.label)}
        </Text>
        <Subtitle deck={deck} stats={stats} />
      </View>
      <View className="h-2 w-full overflow-hidden rounded-full bg-surface-container">
        <View className={`h-full rounded-full ${deck.bar}`} style={{ width: `${Math.round(progress * 100)}%` }} />
      </View>
    </Pressable>
  );
}

function WideDeckCard({ deck, stats }: { deck: DeckDef; stats?: DeckStats }) {
  const { t } = useTranslation();
  const onPress = useDeckPress(deck);
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-between gap-4 rounded-xl border border-outline-variant/50 bg-surface p-4 shadow-md active:scale-95">
      <View className="flex-1 flex-row items-center gap-3.5">
        <View className={`h-11 w-11 items-center justify-center rounded-full ${deck.tint}`}>
          <Icon name={deck.icon} color={deck.iconColor} />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="font-title text-title-md text-on-surface">{t(deck.label)}</Text>
          <Subtitle deck={deck} stats={stats} />
        </View>
      </View>
      {deck.kind === 'pro' && <ProBadge />}
    </Pressable>
  );
}
