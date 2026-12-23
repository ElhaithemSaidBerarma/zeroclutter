import i18n from 'i18next';

/** "4.2 MB" in the current language. */
export function formatBytes(bytes: number): string {
  const units = ['units.b', 'units.kb', 'units.mb', 'units.gb'] as const;
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const number = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: unit >= 2 ? 1 : 0 }).format(value);
  return `${number} ${i18n.t(units[unit])}`;
}

/** "Dec 12, 2026" in the current language. */
export function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** "2:41" or "1:02:05". */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}
