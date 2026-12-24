// Ported from garden_streak and garden_wilting (theme-1-original). Task 4.3. The tree picture is a stage
// icon until the owner's tree images exist (assets/images/tree/stage-1..7, wilted, dried).
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, ToastAndroid, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Text } from '@/components/Text';
import { grove } from '@/db/queries/streak';
import { adsAvailable, lastAdError, showRewardedAd } from '@/services/ads';
import { grantFreeze, loadGarden, rescueWithFreeze, type DayMark, type Garden } from '@/services/garden';
import { useTheme } from '@/theme/ThemeProvider';
import type { ColorToken } from '@/theme/tokens';
import { GOAL_BYTES, GOAL_SWIPES } from '@/utils/garden';
import { formatDateParts } from '@/utils/format';
import { ZitounaHero } from '@/components/garden/ZitounaHero';
import { lastCleanAt } from '@/db/queries/stats';
import { countMedia } from '@/services/media';
import { weedsFor } from '@/utils/weeds';

/** Placeholder art per stage (1 seed … 7 full tree). */
const STAGE_ICON: IconName[] = ['grass', 'spa', 'eco', 'park', 'local_florist', 'nutrition', 'forest'];
const WATER_DECK = 'all';

export default function GardenScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [garden, setGarden] = useState<Garden | null>(null);
  const [trees, setTrees] = useState<ReturnType<typeof grove>>([]);
  const [busy, setBusy] = useState(false);

  const [newPhotos, setNewPhotos] = useState(0);
  const reload = useCallback(() => {
    setGarden(loadGarden());
    setTrees(grove());
    // Weeds (task 6.7): photos taken since the Bin was last emptied; none before the first clean.
    const since = lastCleanAt();
    if (since) void countMedia('photo', { createdAfter: +since }).then(setNewPhotos, () => setNewPhotos(0));
    else setNewPhotos(0);
  }, []);
  useFocusEffect(reload);

  if (!garden) return <SafeAreaView className="flex-1 bg-background" />;

  const wilting = garden.wilting;
  const progress = Math.min(1, Math.max(garden.swipesToday / GOAL_SWIPES, garden.bytesToday / GOAL_BYTES));
  const water = () => router.push({ pathname: '/swipe/[deckId]', params: { deckId: WATER_DECK } });

  const watchAdForFreeze = async () => {
    setBusy(true);
    const result = await showRewardedAd();
    setBusy(false);
    if (result === 'rewarded') {
      grantFreeze();
      ToastAndroid.show(t('garden.freezeAdded'), ToastAndroid.SHORT);
      reload();
    } else if (result === 'failed')
      Alert.alert(
        t('paywall.adFailedTitle'),
        __DEV__ && lastAdError ? `${t('paywall.adFailedBody')}\n\n${lastAdError}` : t('paywall.adFailedBody'),
      );
  };

  const dayLetter = (day: string) => {
    const [y, m, d] = day.split('-').map(Number);
    return formatDateParts(new Date(y, m - 1, d), { weekday: 'narrow' });
  };
  const shortDate = (at: Date | null) => (at ? formatDateParts(at, { month: 'short', day: '2-digit' }) : '');

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScrollView contentContainerClassName="gap-5 px-page-margin pb-8 pt-6">
        {/* Hero */}
        <View className="items-center gap-3">
          <ZitounaHero
            icon={STAGE_ICON[garden.stage - 1]}
            iconSize={40 + garden.stage * 12}
            wilting={wilting}
            weeds={weedsFor(newPhotos)}
            newPhotos={newPhotos}
            onWeeds={() => router.push({ pathname: '/swipe/[deckId]', params: { deckId: 'all' } })}
          />
          {wilting ? (
            <View className="items-center gap-2">
              <View className="flex-row items-center gap-1.5 rounded-full bg-delete-container px-3.5 py-1.5">
                <Icon name="warning" color="on-delete-container" size={16} />
                <Text className="font-label text-label-sm text-on-delete-container">
                  {t('garden.wiltingChip', { count: garden.missedRun })}
                </Text>
              </View>
              <Text className="font-display text-display-lg-mobile text-on-background">{t('garden.save')}</Text>
            </View>
          ) : (
            <View className="items-center gap-1.5">
              <Text className="font-display text-display-lg-mobile text-on-background">{t('garden.name')}</Text>
              <View className="rounded-full bg-primary-container px-3.5 py-1">
                <Text className="font-label text-label-sm text-on-primary-container">
                  {t('garden.stage', {
                    n: garden.stage,
                    name: t(`garden.stages.s${garden.stage as 1 | 2 | 3 | 4 | 5 | 6 | 7}`),
                  })}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Streak card */}
        <View className="gap-4 rounded-xl border border-outline-variant/50 bg-surface p-5 shadow-md">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-1 flex-row items-center gap-2.5">
              <View
                className={`h-11 w-11 items-center justify-center rounded-full ${
                  wilting ? 'bg-delete-container' : 'bg-unsure-container'
                }`}>
                <Icon name="local_fire_department" color={wilting ? 'on-delete-container' : 'on-unsure-container'} />
              </View>
              <Text className="flex-1 font-headline text-headline-md text-on-surface">
                {t(wilting ? 'garden.streakAtRisk' : 'garden.streak', { count: garden.streak })}
              </Text>
            </View>
            {!wilting && garden.streak > 0 && (
              <Text className="font-label text-label-sm text-primary">{t('garden.active')}</Text>
            )}
          </View>

          <View className="flex-row justify-between">
            {garden.week.map(({ day, mark }) => (
              <DayCircle key={day} mark={mark} letter={dayLetter(day)} />
            ))}
          </View>

          <View className="gap-2">
            <Text className="font-body text-body-md text-on-surface-variant">
              {garden.todayMet
                ? t('garden.watered')
                : t('garden.today', { n: Math.min(garden.swipesToday, GOAL_SWIPES), goal: GOAL_SWIPES })}
            </Text>
            <View className="h-2.5 w-full overflow-hidden rounded-full bg-surface-container">
              <View
                className={`h-full rounded-full ${wilting ? 'bg-delete' : 'bg-keep'}`}
                style={{ width: `${progress * 100}%` }}
              />
            </View>
          </View>

          {!garden.todayMet && (
            <Button label={t(wilting ? 'garden.revive' : 'garden.water', { goal: GOAL_SWIPES })} onPress={water} />
          )}
          {wilting &&
            (garden.bonus > 0 ? (
              <Button
                variant="secondary"
                label={t('garden.useFreeze')}
                trailing={<Icon name="ac_unit" color="on-sky" size={18} />}
                onPress={() => {
                  rescueWithFreeze();
                  reload();
                }}
              />
            ) : (
              adsAvailable() && (
                <Button
                  variant="secondary"
                  label={t('garden.adFreeze')}
                  disabled={busy}
                  trailing={<Icon name="ac_unit" color="on-sky" size={18} />}
                  onPress={() => void watchAdForFreeze()}
                />
              )
            ))}
        </View>

        {/* Grove */}
        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="font-title text-title-lg text-on-background">{t('garden.grove')}</Text>
            {trees.length > 0 && (
              <Pressable onPress={() => router.push('/grove')} className="min-h-12 justify-center px-2">
                <Text className="font-label text-label-lg text-primary">{t('garden.seeAll')}</Text>
              </Pressable>
            )}
          </View>
          {trees.length === 0 ? (
            <Text className="font-body text-body-md text-on-surface-variant">{t('garden.groveEmpty')}</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3 pb-1">
              {trees.map((tree) => (
                <View
                  key={tree.id}
                  className="w-24 items-center gap-2 rounded-xl border border-outline-variant/50 bg-surface p-3 shadow-sm">
                  <View
                    className={`h-10 w-10 items-center justify-center rounded-full ${
                      tree.status === 'grown' ? 'bg-primary-container' : 'bg-surface-container'
                    }`}>
                    <Icon
                      name={tree.status === 'grown' ? 'park' : 'deceased'}
                      color={tree.status === 'grown' ? 'on-primary-container' : 'on-surface-variant'}
                    />
                  </View>
                  <Text className="font-label text-label-sm text-on-surface-variant">{shortDate(tree.endedAt)}</Text>
                </View>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Freeze card */}
        {!wilting && (
          <View className="flex-row items-center justify-between gap-3 rounded-xl border border-outline-variant/50 bg-surface p-4 shadow-sm">
            <View className="flex-1 flex-row items-center gap-3">
              <View
                className="h-10 w-10 items-center justify-center rounded-full"
                style={{ backgroundColor: `${colors.sky}4D` }}>
                <Icon name="ac_unit" color="on-sky" />
              </View>
              <Text className="flex-1 font-body text-body-md text-on-surface">
                {t('garden.freezes', { count: garden.freezesLeft })}
              </Text>
            </View>
            {adsAvailable() && (
              <Pressable
                disabled={busy}
                onPress={() => void watchAdForFreeze()}
                className="min-h-12 justify-center px-2">
                <Text className="font-label text-label-sm text-on-unsure-container">{t('garden.adPlusOne')}</Text>
              </Pressable>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const MARK_STYLE: Record<DayMark, { box: string; icon?: IconName; color?: ColorToken }> = {
  met: { box: 'bg-keep', icon: 'check', color: 'on-keep' },
  frozen: { box: 'bg-sky', icon: 'ac_unit', color: 'on-sky' },
  missed: { box: 'bg-delete-container', icon: 'close', color: 'on-delete-container' },
  today: { box: 'border-2 border-keep', icon: 'water_drop', color: 'keep' },
  none: { box: 'border border-outline' },
};

function DayCircle({ mark, letter }: { mark: DayMark; letter: string }) {
  const style = MARK_STYLE[mark];
  return (
    <View className="items-center gap-1">
      <View className={`h-8 w-8 items-center justify-center rounded-full ${style.box}`}>
        {style.icon && style.color && <Icon name={style.icon} color={style.color} size={16} />}
      </View>
      <Text className={`font-label text-label-sm ${mark === 'today' ? 'text-primary' : 'text-on-surface-variant'}`}>
        {letter}
      </Text>
    </View>
  );
}
