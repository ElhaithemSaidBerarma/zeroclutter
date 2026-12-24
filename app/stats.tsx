// Stats: port of stats.html (theme-1-original), task 4.5. Totals only, all from the local database.
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/Icon';
import { Text } from '@/components/Text';
import { bestStreak, getStats } from '@/db/queries/stats';
import { loadGarden, type DayMark } from '@/services/garden';
import { formatBytes, formatDateParts } from '@/utils/format';

const GB = 1024 ** 3;

const Card = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <View className={`gap-3 rounded-xl border border-outline-variant/50 bg-surface p-5 shadow-md ${className}`}>
    {children}
  </View>
);

const MARK: Record<DayMark, { box: string; icon?: IconName; color: 'on-keep' | 'on-unsure' | 'on-surface-variant' }> = {
  met: { box: 'bg-keep', icon: 'check', color: 'on-keep' },
  frozen: { box: 'bg-primary-container', icon: 'ac_unit', color: 'on-surface-variant' },
  missed: { box: 'bg-surface-container', icon: 'close', color: 'on-surface-variant' },
  today: { box: 'bg-unsure', icon: 'local_fire_department', color: 'on-unsure' },
  none: { box: 'bg-surface-container', color: 'on-surface-variant' },
};

export default function StatsScreen() {
  const { t } = useTranslation();
  const [data] = useState(() => {
    const garden = loadGarden();
    return { ...getStats(), garden, best: bestStreak(garden.streak) };
  });
  const { weeks, garden } = data;
  const maxWeek = Math.max(1, ...weeks.map((w) => w.bytes));
  const decided = data.kept + data.deleted;
  const keepPct = decided ? Math.round((data.kept / decided) * 100) : 0;

  const badges: { icon: IconName; label: string; done: boolean }[] = [
    { icon: 'eco', label: t('stats.badgeGb'), done: data.totalFreed >= GB },
    { icon: 'bolt', label: t('stats.badgeSwipes'), done: data.reviewed >= 1000 },
    { icon: 'local_fire_department', label: t('stats.badgeStreak'), done: data.best >= 7 },
  ];

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-5 px-page-margin pb-8 pt-6">
        <View className="flex-row items-center gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('settings.back')}
            onPress={() => router.back()}
            className="h-12 w-12 items-center justify-center rounded-full border border-outline-variant/60 bg-surface shadow-sm active:scale-95">
            <Icon name="arrow_back" color="on-surface" mirrorInRTL />
          </Pressable>
          <Text className="flex-1 font-headline text-headline-lg text-on-background">{t('screens.stats')}</Text>
          <View className="flex-row items-center gap-1.5 rounded-full bg-unsure-container px-3.5 py-1.5">
            <Icon name="local_fire_department" color="on-unsure-container" size={18} />
            <Text className="font-label text-label-sm text-on-unsure-container">
              {t('stats.streak', { count: garden.streak })}
            </Text>
          </View>
        </View>

        <Card className="gap-4">
          <View className="flex-row items-baseline justify-between">
            <View>
              <Text className="font-label text-label-sm text-on-surface-variant">{t('stats.totalFreed')}</Text>
              <Text className="font-headline text-headline-md text-on-surface">{formatBytes(data.totalFreed)}</Text>
            </View>
            <Text className="font-label text-label-sm text-primary">{t('stats.last4')}</Text>
          </View>
          <View className="h-36 flex-row items-end gap-4">
            {weeks.map((w, i) => {
              const current = i === weeks.length - 1;
              const [y, m, d] = w.start.split('-').map(Number);
              return (
                <View key={w.start} className="h-full flex-1 items-center justify-end gap-1.5">
                  <Text className={`font-label text-label-sm ${current ? 'text-primary' : 'text-on-surface-variant'}`}>
                    {formatBytes(w.bytes)}
                  </Text>
                  <View
                    className={`w-full rounded-lg ${current ? 'bg-keep' : 'bg-primary-container'}`}
                    style={{ height: Math.max(6, (w.bytes / maxWeek) * 80) }}
                  />
                  <Text
                    className={`font-label text-label-sm ${current ? 'text-on-surface' : 'text-on-surface-variant'}`}>
                    {formatDateParts(new Date(y, m - 1, d), { day: 'numeric', month: 'short' })}
                  </Text>
                </View>
              );
            })}
          </View>
        </Card>

        <Card>
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="font-label text-label-sm text-on-surface-variant">{t('stats.reviewed')}</Text>
              <Text className="font-headline text-headline-md text-on-surface">{data.reviewed}</Text>
            </View>
            <View className="items-end">
              <Text className="font-label text-label-sm text-on-surface-variant">{t('stats.keepVsDelete')}</Text>
              <Text className="font-title text-title-md text-on-surface">
                {decided ? `${keepPct}% / ${100 - keepPct}%` : '–'}
              </Text>
            </View>
          </View>
          <View
            className={`h-3 w-full flex-row overflow-hidden rounded-full ${decided ? 'bg-delete' : 'bg-surface-container'}`}>
            {decided > 0 && <View className="h-full bg-keep" style={{ width: `${keepPct}%` }} />}
          </View>
          <View className="flex-row items-center justify-between">
            <Text className="font-label text-label-sm text-primary">{t('stats.kept', { count: data.kept })}</Text>
            <Text className="font-label text-label-sm text-on-delete-container">
              {t('stats.deleted', { count: data.deleted })}
            </Text>
          </View>
        </Card>

        <Card>
          <Text className="font-title text-title-md text-on-surface">{t('stats.calendar')}</Text>
          <View className="flex-row justify-between">
            {garden.week.map(({ day, mark }) => {
              const [y, m, d] = day.split('-').map(Number);
              const style = MARK[mark];
              return (
                <View key={day} className="items-center gap-1.5">
                  <Text
                    className={`font-label text-label-sm ${mark === 'today' ? 'text-primary' : 'text-on-surface-variant'}`}>
                    {formatDateParts(new Date(y, m - 1, d), { weekday: 'narrow' })}
                  </Text>
                  <View className={`h-9 w-9 items-center justify-center rounded-full ${style.box}`}>
                    {style.icon && <Icon name={style.icon} color={style.color} size={18} />}
                  </View>
                </View>
              );
            })}
          </View>
        </Card>

        <View className="gap-3">
          <Text className="font-title text-title-md text-on-background">{t('stats.badges')}</Text>
          <View className="flex-row gap-3">
            {badges.map((b) => (
              <View
                key={b.label}
                accessibilityLabel={`${b.label}${b.done ? '' : ` (${t('stats.locked')})`}`}
                className={`flex-1 items-center gap-2 rounded-xl border border-outline-variant/50 bg-surface p-3.5 shadow-sm ${
                  b.done ? '' : 'opacity-50'
                }`}>
                <View
                  className={`h-11 w-11 items-center justify-center rounded-full ${
                    b.done ? 'bg-primary-container' : 'bg-surface-container'
                  }`}>
                  <Icon
                    name={b.done ? b.icon : 'lock'}
                    color={b.done ? 'on-primary-container' : 'on-surface-variant'}
                  />
                </View>
                <Text className="text-center font-label text-label-sm text-on-surface">{b.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
