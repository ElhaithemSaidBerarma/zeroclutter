import i18n from 'i18next';

/**
 * Locale for numbers and dates. Arabic uses normal digits 0-9, not Arabic-Indic ones (owner, 2026-12-24).
 */
export const formatLocale = () => (i18n.language === 'ar' ? 'ar-u-nu-latn' : i18n.language);

/** Turns any Arabic-Indic digits and separators into 0-9 , . (in case the phone ignores "nu-latn"). */
export const latinDigits = (text: string) =>
  text
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x660))
    .replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x6f0))
    .replace(/\u066B/g, '.')
    .replace(/\u066C/g, ',');

/** Date text in the current language with normal digits. */
export const formatDateParts = (date: Date, options: Intl.DateTimeFormatOptions) =>
  latinDigits(new Intl.DateTimeFormat(formatLocale(), options).format(date));

/** "4.2 MB" in the current language. */
export function formatBytes(bytes: number): string {
  const units = ['units.b', 'units.kb', 'units.mb', 'units.gb'] as const;
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const number = latinDigits(
    new Intl.NumberFormat(formatLocale(), { maximumFractionDigits: unit >= 2 ? 1 : 0 }).format(value),
  );
  return `${number} ${i18n.t(units[unit])}`;
}

/** "Dec 12, 2026" in the current language. */
export function formatDate(ms: number): string {
  return formatDateParts(new Date(ms), { day: 'numeric', month: 'short', year: 'numeric' });
}

/** "2:41" or "1:02:05". */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}
