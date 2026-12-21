// Every font file the themes use. Keys are the family names used in themes.ts.
export const FONT_FILES = {
  Inter_400Regular: require('../../assets/fonts/Inter_400Regular.ttf'),
  Inter_600SemiBold: require('../../assets/fonts/Inter_600SemiBold.ttf'),
  Inter_700Bold: require('../../assets/fonts/Inter_700Bold.ttf'),
  Inter_800ExtraBold: require('../../assets/fonts/Inter_800ExtraBold.ttf'),
  BarlowCondensed_300Light: require('../../assets/fonts/BarlowCondensed_300Light.ttf'),
  BarlowCondensed_400Regular: require('../../assets/fonts/BarlowCondensed_400Regular.ttf'),
  JetBrainsMono_500Medium: require('../../assets/fonts/JetBrainsMono_500Medium.ttf'),
  IBMPlexSansArabic_300Light: require('../../assets/fonts/IBMPlexSansArabic_300Light.ttf'),
  IBMPlexSansArabic_400Regular: require('../../assets/fonts/IBMPlexSansArabic_400Regular.ttf'),
  IBMPlexSansArabic_500Medium: require('../../assets/fonts/IBMPlexSansArabic_500Medium.ttf'),
  IBMPlexSansArabic_700Bold: require('../../assets/fonts/IBMPlexSansArabic_700Bold.ttf'),
} as const;

export type FontFamily = keyof typeof FONT_FILES;
