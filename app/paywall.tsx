// Ported from design/theme-1-original/.../paywall/code.html. Prices follow D8 ($9.99 lifetime,
// $14.99/year; the mockup's $24.99 is outdated). Opened from Pro decks and when the free daily delete
// limit is reached (?reason=limit). Without a store account there is nothing to buy, so the main button
// turns Pro on for free as a demo (owner, 2027-01-01); the real purchase code stays ready behind it.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, ToastAndroid, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Text } from '@/components/Text';
import { adsAvailable, lastAdError, showRewardedAd } from '@/services/ads';
import {
  grantAdBonus,
  PLAN_PRICES,
  purchase,
  purchasesAvailable,
  restorePurchases,
  setPro,
  useIsPro,
  type ProPlan,
  type PurchaseResult,
} from '@/services/pro';
import { startScoring, stopScoring } from '@/services/photoScores';

const BENEFITS = ['paywall.unlimited', 'paywall.smartDecks', 'paywall.noAds'] as const;

export default function PaywallScreen() {
  const { t } = useTranslation();
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const [plan, setPlan] = useState<ProPlan>('lifetime');
  const [busy, setBusy] = useState(false);
  const pro = useIsPro();
  const demo = !purchasesAvailable();

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const report = (result: PurchaseResult) => {
    if (result === 'purchased') close();
    else if (result === 'unavailable') Alert.alert(t('paywall.soonTitle'), t('paywall.soonBody'));
    else if (result === 'failed') Alert.alert(t('paywall.failedTitle'), t('paywall.failedBody'));
  };

  const run = async (action: () => Promise<PurchaseResult>) => {
    setBusy(true);
    const result = await action();
    setBusy(false);
    report(result);
  };

  const toggleDemo = (on: boolean) => {
    setPro(on);
    if (on) {
      void startScoring(); // Duplicates / Blurry need the photos checked once
      ToastAndroid.show(t('paywall.demoOn'), ToastAndroid.SHORT);
    } else stopScoring();
    close();
  };

  const watchAd = async () => {
    setBusy(true);
    const result = await showRewardedAd();
    setBusy(false);
    if (result === 'rewarded') {
      grantAdBonus();
      ToastAndroid.show(t('paywall.adThanks'), ToastAndroid.LONG);
      close();
    } else if (result === 'failed')
      Alert.alert(
        t('paywall.adFailedTitle'),
        __DEV__ && lastAdError ? `${t('paywall.adFailedBody')}\n\n${lastAdError}` : t('paywall.adFailedBody'),
      );
  };

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Owner, 2026-12-24: buttons stay pinned at the bottom; only the content above scrolls on small screens. */}
      <ScrollView className="flex-1" contentContainerClassName="flex-grow gap-4 px-page-margin pb-4 pt-4">
        <View className="flex-row justify-end">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('paywall.close')}
            onPress={close}
            className="h-12 w-12 items-center justify-center rounded-full border border-outline-variant/60 bg-surface shadow-sm active:scale-95">
            <Icon name="close" color="on-surface" />
          </Pressable>
        </View>

        <View className="flex-1 justify-center gap-5">
          <View className="items-center gap-2">
            <View className="h-16 w-16 items-center justify-center rounded-full bg-unsure shadow-md">
              <Icon name="workspace_premium" color="on-unsure" size={34} />
            </View>
            <Text className="text-center font-display text-display-lg-mobile text-on-background">
              {t('paywall.title')}
            </Text>
            <Text className="text-center font-body text-body-md text-on-surface-variant">
              {t(pro ? 'paywall.youArePro' : reason === 'limit' ? 'paywall.limitBody' : 'paywall.body')}
            </Text>
          </View>

          <View className="gap-2.5 rounded-xl border border-outline-variant/50 bg-surface p-4 shadow-md">
            {BENEFITS.map((key) => (
              <View key={key} className="flex-row items-center gap-3">
                <Icon name="check_circle" color="primary" />
                <Text className="flex-1 font-title text-title-md text-on-surface">{t(key)}</Text>
              </View>
            ))}
          </View>

          {!pro && (
            <View accessibilityRole="radiogroup" className="gap-3">
              <PlanCard
                selected={plan === 'lifetime'}
                onPress={() => setPlan('lifetime')}
                title={t('paywall.lifetime')}
                subtitle={t('paywall.lifetimeBody')}
                price={PLAN_PRICES.lifetime}
                badge={t('paywall.bestValue')}
              />
              <PlanCard
                selected={plan === 'yearly'}
                onPress={() => setPlan('yearly')}
                title={t('paywall.yearly')}
                subtitle={t('paywall.yearlyBody')}
                price={t('paywall.perYear', { price: PLAN_PRICES.yearly })}
              />
            </View>
          )}
        </View>
      </ScrollView>

      <View className="gap-2 border-t border-outline-variant/40 bg-background px-page-margin pb-2 pt-3">
        {demo && !pro && (
          <>
            <Button label={t('paywall.tryDemo')} onPress={() => toggleDemo(true)} />
            <Text className="text-center font-body text-label-sm text-on-surface-variant">{t('paywall.demoNote')}</Text>
          </>
        )}
        {demo && pro && <Button variant="secondary" label={t('paywall.demoOff')} onPress={() => toggleDemo(false)} />}
        {!demo && !pro && (
          <Button
            label={t(plan === 'lifetime' ? 'paywall.continueLifetime' : 'paywall.continueYearly')}
            disabled={busy}
            onPress={() => void run(() => purchase(plan))}
          />
        )}
        {/* Task 4.2: only when the free limit is reached, only after a tap, never for Pro. */}
        {!pro && reason === 'limit' && adsAvailable() && (
          <Button
            variant="secondary"
            label={t('paywall.watchAd')}
            disabled={busy}
            trailing={<Icon name="play_circle" color="on-surface" size={18} />}
            onPress={() => void watchAd()}
          />
        )}
        <View className="flex-row items-center justify-center gap-6">
          {!demo && (
            <Pressable
              disabled={busy}
              onPress={() => void run(restorePurchases)}
              className="min-h-12 justify-center px-2">
              <Text className="font-label text-label-sm text-on-surface-variant">{t('paywall.restore')}</Text>
            </Pressable>
          )}
          <Pressable onPress={close} className="min-h-12 justify-center px-2">
            <Text className="font-label text-label-sm text-on-surface-variant">
              {t(pro ? 'paywall.close' : 'paywall.notNow')}
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

function PlanCard({
  selected,
  onPress,
  title,
  subtitle,
  price,
  badge,
}: {
  selected: boolean;
  onPress: () => void;
  title: string;
  subtitle: string;
  price: string;
  badge?: string;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`min-h-12 flex-row items-center justify-between gap-3 rounded-xl bg-surface p-5 ${
        selected ? 'border-2 border-keep shadow-md' : 'border border-outline-variant shadow-sm'
      }`}>
      {!!badge && (
        <View className="absolute -top-3 start-5 rounded-full bg-keep px-3 py-0.5 shadow-sm">
          <Text className="font-label text-label-sm text-on-keep">{badge}</Text>
        </View>
      )}
      <View className="flex-1 gap-0.5">
        <Text className="font-title text-title-lg text-on-surface">{title}</Text>
        <Text className="font-body text-body-md text-on-surface-variant">{subtitle}</Text>
      </View>
      <Text className="font-headline text-headline-md text-on-surface">{price}</Text>
    </Pressable>
  );
}
