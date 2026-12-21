import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { changeLanguage, useLanguage } from '@/i18n';
import { LANGUAGES } from '@/i18n/languages';

/** Three language choices; used in onboarding and Settings. */
export function LanguagePicker() {
  const { t } = useTranslation();
  const current = useLanguage();

  return (
    <View className="gap-gutter-sm">
      <View className="flex-row gap-gutter-sm">
        {LANGUAGES.map((language) => {
          const active = language === current;
          return (
            <Pressable
              key={language}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              onPress={() => changeLanguage(language)}
              className={`min-h-[48px] flex-1 items-center justify-center rounded-full border ${
                active ? 'border-primary bg-primary' : 'border-outline-variant bg-surface'
              }`}>
              {/* Each language is shown in its own name and font. */}
              <Text
                className={`text-label-lg ${language === 'ar' ? 'font-arabic' : 'font-label'} ${
                  active ? 'text-on-primary' : 'text-on-surface'
                }`}>
                {t(`language.${language}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text className="font-body text-label-sm text-on-surface-variant">{t('language.reloadNote')}</Text>
    </View>
  );
}
