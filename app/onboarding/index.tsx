// Ported from design/theme-1-original/.../onboarding/code.html (3 slides in one screen).
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { LanguagePicker } from '@/components/LanguagePicker';
import { SLIDES } from '@/components/onboarding/Slides';
import { Text } from '@/components/Text';

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const isLast = index === SLIDES.length - 1;
  const Slide = SLIDES[index];

  // Slides → first setup (task 3.5) → photo permission.
  const goToPermission = () => router.replace('/onboarding/setup');

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView contentContainerClassName="min-h-full justify-between gap-6 px-page-margin py-6">
        {/* Top: language picker & skip */}
        <View className="flex-row items-center justify-between gap-2">
          <LanguagePicker />
          <Pressable onPress={goToPermission} className="min-h-12 items-center justify-center px-3">
            <Text className="font-label text-label-lg text-on-surface-variant">{t('onboarding.skip')}</Text>
          </Pressable>
        </View>

        {/* Slide */}
        <Animated.View key={index} entering={FadeIn.duration(280)} className="flex-1 justify-center">
          <Slide />
        </Animated.View>

        {/* Bottom: dots & next */}
        <View className="gap-5 pb-2">
          <View accessibilityRole="tablist" className="flex-row items-center justify-center gap-2">
            {SLIDES.map((_, i) => (
              <Pressable
                key={i}
                accessibilityRole="tab"
                accessibilityState={{ selected: i === index }}
                accessibilityLabel={t('onboarding.slideLabel', { n: i + 1 })}
                hitSlop={12}
                onPress={() => setIndex(i)}
                className={`h-2.5 rounded-full ${i === index ? 'w-6 bg-keep' : 'w-2.5 bg-outline-variant'}`}
              />
            ))}
          </View>
          <Button
            label={isLast ? t('onboarding.getStarted') : t('onboarding.next')}
            onPress={isLast ? goToPermission : () => setIndex(index + 1)}
            trailing={<Icon name="arrow_forward" color="on-keep" size={18} mirrorInRTL />}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
