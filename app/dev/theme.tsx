// Temporary developer screen (tasks 0.2–0.3): shows every theme token. Removed before launch.
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LanguagePicker } from '@/components/LanguagePicker';
import { getDatabaseInfo } from '@/db/queries/devInfo';
import { setOnboardingDone } from '@/db/queries/settings';
import { Text } from '@/components/Text';
import { useThemeStore } from '@/store/theme';
import type { ColorMode, ThemeId } from '@/theme/tokens';

// Full class names written out so Tailwind can find them.
const SWATCHES: [string, string][] = [
  ['background', 'bg-background'],
  ['on-background', 'bg-on-background'],
  ['surface', 'bg-surface'],
  ['on-surface', 'bg-on-surface'],
  ['surface-container', 'bg-surface-container'],
  ['on-surface-variant', 'bg-on-surface-variant'],
  ['outline', 'bg-outline'],
  ['outline-variant', 'bg-outline-variant'],
  ['primary', 'bg-primary'],
  ['on-primary', 'bg-on-primary'],
  ['primary-container', 'bg-primary-container'],
  ['on-primary-container', 'bg-on-primary-container'],
  ['keep', 'bg-keep'],
  ['on-keep', 'bg-on-keep'],
  ['delete', 'bg-delete'],
  ['on-delete', 'bg-on-delete'],
  ['delete-container', 'bg-delete-container'],
  ['on-delete-container', 'bg-on-delete-container'],
  ['unsure', 'bg-unsure'],
  ['on-unsure', 'bg-on-unsure'],
  ['unsure-container', 'bg-unsure-container'],
  ['on-unsure-container', 'bg-on-unsure-container'],
  ['sky', 'bg-sky'],
  ['on-sky', 'bg-on-sky'],
  ['lavender', 'bg-lavender'],
  ['on-lavender', 'bg-on-lavender'],
];

const FONTS: [string, string][] = [
  ['display', 'font-display text-display-lg-mobile'],
  ['headline', 'font-headline text-headline-lg'],
  ['title', 'font-title text-title-lg'],
  ['body', 'font-body text-body-lg'],
  ['label', 'font-label text-label-lg'],
  ['mono', 'font-mono text-label-lg'],
];

const RADII: [string, string][] = [
  ['sm', 'rounded-sm'],
  ['DEFAULT', 'rounded'],
  ['md', 'rounded-md'],
  ['lg', 'rounded-lg'],
  ['xl', 'rounded-xl'],
  ['full', 'rounded-full'],
];

function Choice<T extends string>({ value, current, onPress }: { value: T; current: T; onPress: (v: T) => void }) {
  const active = value === current;
  return (
    <Pressable
      onPress={() => onPress(value)}
      className={`min-h-[48px] flex-1 items-center justify-center rounded-full border ${
        active ? 'border-primary bg-primary' : 'border-outline-variant bg-surface'
      }`}>
      <Text className={`font-label text-label-lg ${active ? 'text-on-primary' : 'text-on-surface'}`}>{value}</Text>
    </Pressable>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-gutter-md">
      <Text className="font-label text-label-sm uppercase text-on-surface-variant">{title}</Text>
      {children}
    </View>
  );
}

export default function ThemeDevScreen() {
  const { t } = useTranslation();
  const { themeId, colorMode, setTheme, setColorMode } = useThemeStore();
  const dbInfo = getDatabaseInfo();

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-section px-page-margin py-gutter-xl">
        <Text className="font-headline text-headline-lg text-on-background">{t('dev.tokensTitle')}</Text>

        <Section title={t('dev.database')}>
          {(
            [
              ['launches', dbInfo.launches],
              ['migrations', dbInfo.migrations],
              ['tables', dbInfo.tables],
            ] as const
          ).map(([key, value]) => (
            <View key={key} className="flex-row justify-between">
              <Text className="font-body text-body-md text-on-surface-variant">{t(`dev.${key}`)}</Text>
              <Text className="font-title text-title-md tabular-nums text-on-surface">{value}</Text>
            </View>
          ))}
        </Section>

        <Pressable
          onPress={() => setOnboardingDone(false)}
          className="min-h-[48px] items-center justify-center rounded-full border border-outline-variant bg-surface">
          <Text className="font-label text-label-lg text-on-surface">{t('dev.resetOnboarding')}</Text>
        </Pressable>

        <Section title={t('language.title')}>
          <LanguagePicker />
        </Section>

        <Section title={t('dev.theme')}>
          <View className="flex-row gap-gutter-sm">
            {(['original', 'electricMyth'] as ThemeId[]).map((id) => (
              <Choice key={id} value={id} current={themeId} onPress={setTheme} />
            ))}
          </View>
          <View className="flex-row gap-gutter-sm">
            {(['system', 'light', 'dark'] as ColorMode[]).map((mode) => (
              <Choice key={mode} value={mode} current={colorMode} onPress={setColorMode} />
            ))}
          </View>
        </Section>

        <Section title={t('dev.fonts')}>
          {FONTS.map(([name, cls]) => (
            <Text key={name} className={`${cls} text-on-background`}>
              {name} · {t('dev.sample')}
            </Text>
          ))}
          <Text className="font-arabic text-arabic-md text-on-background">arabic · اسحب للتنظيف ٣٫٤ جيجابايت</Text>
        </Section>

        <Section title={t('dev.actions')}>
          <View className="flex-row gap-gutter-sm">
            <View className="min-h-[48px] flex-1 items-center justify-center rounded-full bg-delete">
              <Text className="font-label text-label-lg text-on-delete">{t('dev.delete')}</Text>
            </View>
            <View className="min-h-[48px] flex-1 items-center justify-center rounded-full bg-unsure">
              <Text className="font-label text-label-lg text-on-unsure">{t('dev.unsure')}</Text>
            </View>
            <View className="min-h-[48px] flex-1 items-center justify-center rounded-full bg-keep">
              <Text className="font-label text-label-lg text-on-keep">{t('dev.keep')}</Text>
            </View>
          </View>
        </Section>

        <Section title={t('dev.radii')}>
          <View className="flex-row flex-wrap gap-gutter-md">
            {RADII.map(([name, cls]) => (
              <View key={name} className={`h-16 w-20 items-center justify-center px-gutter-xs border border-outline-variant bg-surface-container ${cls}`}>
                <Text numberOfLines={1} adjustsFontSizeToFit className="font-label text-label-sm text-on-surface">
                  {name}
                </Text>
              </View>
            ))}
          </View>
        </Section>

        <Section title={t('dev.colors')}>
          <View className="flex-row flex-wrap gap-gutter-sm">
            {SWATCHES.map(([name, cls]) => (
              <View key={name} className="w-[31%] gap-gutter-xs">
                <View className={`h-12 rounded border border-outline-variant/50 ${cls}`} />
                <Text className="font-body text-label-sm text-on-surface-variant">{name}</Text>
              </View>
            ))}
          </View>
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}
