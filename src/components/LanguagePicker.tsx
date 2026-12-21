import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import i18n, { changeLanguage, needsRestart, useLanguage } from '@/i18n';
import { LANGUAGES, type Language } from '@/i18n/languages';

import { ConfirmDialog } from './ConfirmDialog';
import { Text } from './Text';

/** Segmented language picker, ported from the onboarding header in the Original design. */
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
    <View
      accessibilityRole="radiogroup"
      className="flex-row items-center self-start rounded-full border border-outline-variant bg-surface p-1 shadow-sm">
      {LANGUAGES.map((language) => {
        const active = language === current;
        return (
          <Pressable
            key={language}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            onPress={() => choose(language)}
            className={`min-h-10 items-center justify-center rounded-full px-3 ${active ? 'bg-keep' : ''}`}>
            {/* Each language is shown in its own name and font. */}
            <Text
              className={`${language === 'ar' ? 'font-arabic text-arabic-md' : 'font-label text-label-sm'} ${
                active ? 'text-on-keep' : 'text-on-surface-variant'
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
