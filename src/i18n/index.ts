import { reloadAppAsync } from 'expo';
import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import { Alert, I18nManager } from 'react-native';

import { useLanguageStore } from '@/store/language';

import ar from './ar.json';
import en from './en.json';
import fr from './fr.json';
import { deviceLanguage, isRTLLanguage, type Language } from './languages';

export const resources = { en: { translation: en }, fr: { translation: fr }, ar: { translation: ar } } as const;

/**
 * Tell React Native which direction to use. The change only applies after a reload.
 * Returns true when the running app has the wrong direction.
 */
function applyDirection(language: Language): boolean {
  const rtl = isRTLLanguage(language);
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  return I18nManager.isRTL !== rtl;
}

const startLanguage = useLanguageStore.getState().language ?? deviceLanguage();
applyDirection(startLanguage);

i18n.use(initReactI18next).init({
  resources,
  lng: startLanguage,
  fallbackLng: 'en',
  interpolation: { escapeValue: false }, // React already escapes
});

/** True when switching to this language needs a restart (Arabic ↔ others). */
export const needsRestart = (language: Language) => isRTLLanguage(language) !== I18nManager.isRTL;

async function applyLanguage(language: Language) {
  useLanguageStore.getState().setLanguage(language);
  await i18n.changeLanguage(language);
  if (applyDirection(language)) await reloadAppAsync('Text direction changed');
}

/**
 * Switch language. Same direction (English ↔ French): instant.
 * Direction change (Arabic ↔ others): asks first, in the new language, then restarts.
 */
export function changeLanguage(language: Language) {
  if (!needsRestart(language)) {
    void applyLanguage(language);
    return;
  }
  const tNew = i18n.getFixedT(language);
  Alert.alert(tNew('language.restartTitle'), tNew('language.restartMessage'), [
    { text: tNew('language.restartCancel'), style: 'cancel' },
    { text: tNew('language.restartConfirm'), onPress: () => void applyLanguage(language) },
  ]);
}

/** Current language, typed. */
export function useLanguage(): Language {
  const { i18n: instance } = useTranslation();
  return (instance.resolvedLanguage ?? 'en') as Language;
}

export default i18n;
