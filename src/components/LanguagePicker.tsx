import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import i18n, { changeLanguage, needsRestart, useLanguage } from '@/i18n';
import { LANGUAGES, type Language } from '@/i18n/languages';

import { ConfirmDialog } from './ConfirmDialog';
import { Text } from './Text';

/** Three language choices; used in onboarding and Settings. */
export function LanguagePicker() {
  const { t } = useTranslation();
  const current = useLanguage();
  const [pending, setPending] = useState<Language | null>(null);

  const choose = (language: Language) => {
    if (language === current) return;
    if (needsRestart(language)) setPending(language);
    else void changeLanguage(language);
  };

  // The restart question is written in the language being switched to.
  const tNew = i18n.getFixedT(pending ?? current);

  return (
    <View className="flex-row gap-gutter-sm">
      {LANGUAGES.map((language) => {
        const active = language === current;
        return (
          <Pressable
            key={language}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            onPress={() => choose(language)}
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

      <ConfirmDialog
        visible={pending !== null}
        title={tNew('language.restartTitle')}
        message={tNew('language.restartMessage')}
        confirmLabel={tNew('language.restartConfirm')}
        cancelLabel={tNew('language.restartCancel')}
        fontClass={pending === 'ar' ? 'font-arabic' : undefined}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) void changeLanguage(pending);
          setPending(null);
        }}
      />
    </View>
  );
}
