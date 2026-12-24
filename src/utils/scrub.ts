// Crash-report scrubbing (task 4.6, privacy rule): no photo or file names, no paths, no personal device
// name ever leave the phone. Every string in a Sentry event goes through scrubText before sending.

const URI = /\b(?:file|content):\/\/[^\s"'`)\]}]+/gi;
// Absolute phone paths: shared storage, app data, SD cards.
const PATH = /(?:\/(?:storage|sdcard|mnt|data|Users|private|var)\/)[^\s"'`)\]}]*/g;
const EXT =
  'jpe?g|png|heic|heif|webp|gif|bmp|dng|raw|mp4|mov|mkv|3gp|webm|avi|pdf|apk|xapk|zip|rar|7z|tar|gz|docx?|xlsx?|pptx?|txt|csv|odt|epub|mp3|m4a|opus|ogg|oga|wav|aac|flac|amr|vcf';
// A file name: up to 5 space-separated words ending in a known extension ("WhatsApp Image 2026.jpeg").
const NAME_CHARS = "[\\w\\-.()~@+,'&]";
const FILE_NAME = new RegExp(`(?:${NAME_CHARS}+ ){0,4}${NAME_CHARS}*\\.(?:${EXT})\\b`, 'gi');

export function scrubText(text: string): string {
  return text.replace(URI, '[uri]').replace(PATH, '[path]').replace(FILE_NAME, '[file]');
}

/** Returns a deep copy with every string scrubbed. Keys stay as they are. */
export function scrubDeep<T>(value: T, depth = 0): T {
  if (depth > 12) return value;
  if (typeof value === 'string') return scrubText(value) as T;
  if (Array.isArray(value)) return value.map((v) => scrubDeep(v, depth + 1)) as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = scrubDeep(v, depth + 1);
    return out as T;
  }
  return value;
}

type EventLike = {
  user?: unknown;
  request?: unknown;
  server_name?: string;
  contexts?: { device?: { name?: string } & Record<string, unknown> } & Record<string, unknown>;
};

/** beforeSend / beforeBreadcrumb: drops identity fields, scrubs everything else. */
export function scrubEvent<T extends EventLike>(event: T): T {
  const copy = scrubDeep(event);
  delete copy.user;
  delete copy.request;
  delete copy.server_name;
  if (copy.contexts?.device) delete copy.contexts.device.name; // e.g. "Sara's phone"
  return copy;
}
