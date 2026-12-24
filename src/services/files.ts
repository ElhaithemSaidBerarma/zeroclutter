// Files (task 3.1): All files access, listing, and the folder-picker fallback. Android only.
import { Directory, File } from 'expo-file-system';
import { Platform } from 'react-native';

import { getSkippedFolders } from '@/db/queries/settings';

import { FileScanner, type ScannedFile } from '../../modules/file-scanner';

/** True on builds that have the 3.1 native functions (older dev builds only have trashMedia). */
export const filesSupported = () => Platform.OS === 'android' && typeof FileScanner?.listFiles === 'function';

export const hasAllFilesAccess = () => (filesSupported() ? FileScanner!.hasAllFilesAccess() : false);

/** Opens the system page; the caller re-checks hasAllFilesAccess when the app is active again. */
export const requestAllFilesAccess = () => (filesSupported() ? FileScanner!.requestAllFilesAccess() : false);

/** Folder groups the Files deck scans; each can be turned off in Settings (task 4.5). */
export const FOLDER_GROUPS = [
  { id: 'download', dirs: ['Download'] },
  { id: 'documents', dirs: ['Documents'] },
  {
    id: 'whatsapp',
    dirs: ['Android/media/com.whatsapp/WhatsApp/Media/WhatsApp Documents', 'WhatsApp/Media/WhatsApp Documents'],
  },
  { id: 'telegram', dirs: ['Telegram', 'Android/media/org.telegram.messenger/Telegram'] },
] as const;
export type FolderGroupId = (typeof FOLDER_GROUPS)[number]['id'];

/** Where clutter usually lives, minus the groups turned off. Missing folders are simply skipped. */
export function defaultFileDirs(): string[] {
  if (!filesSupported()) return [];
  const root = FileScanner!.storageRoot();
  const skipped = getSkippedFolders();
  return FOLDER_GROUPS.filter((g) => !skipped.includes(g.id)).flatMap((g) => g.dirs.map((d) => `${root}/${d}`));
}

/** Music, recordings and voice notes (Audio deck). */
export function audioDirs(): string[] {
  if (!filesSupported()) return [];
  const root = FileScanner!.storageRoot();
  const whatsapp = [`${root}/Android/media/com.whatsapp/WhatsApp/Media`, `${root}/WhatsApp/Media`];
  return [
    `${root}/Music`,
    `${root}/Recordings`,
    `${root}/Podcasts`,
    `${root}/Audiobooks`,
    `${root}/Download`,
    ...whatsapp.flatMap((dir) => [`${dir}/WhatsApp Voice Notes`, `${dir}/WhatsApp Audio`]),
    `${root}/Telegram`,
    `${root}/Android/media/org.telegram.messenger/Telegram`,
  ];
}

export async function listFiles(
  dirs: string[],
  options: { extensions?: string[]; offset?: number; limit?: number } = {},
): Promise<{ files: ScannedFile[]; total: number }> {
  if (!filesSupported()) return { files: [], total: 0 };
  return FileScanner!.listFiles(dirs, options.extensions ?? null, options.offset ?? 0, options.limit ?? 200);
}

/**
 * Fallback when All files access is refused: the user picks one folder (system picker), and we list
 * what is inside it, biggest first. Only that folder is readable.
 */
export async function pickFolderFiles(): Promise<ScannedFile[] | null> {
  let dir: Directory;
  try {
    dir = await Directory.pickDirectoryAsync();
  } catch {
    return null; // picker closed
  }
  const out: ScannedFile[] = [];
  const walk = (d: Directory, depth: number) => {
    for (const entry of d.list()) {
      if (entry instanceof Directory) {
        if (depth < 4) walk(entry, depth + 1);
      } else if (entry instanceof File) {
        out.push({
          name: entry.name,
          path: entry.uri,
          size: entry.size ?? 0,
          mime: entry.type || null,
          modified: entry.modificationTime ?? 0,
          sourceApp: d.name,
        });
      }
    }
  };
  walk(dir, 0);
  return out.sort((a, b) => b.size - a.size);
}

/** Opens a file with the system viewer. false when this build cannot (older build or not indexed). */
export async function openFile(path: string, mime: string | null): Promise<boolean> {
  if (typeof FileScanner?.openFile !== 'function') return false;
  try {
    return await FileScanner.openFile(path, mime);
  } catch {
    return false;
  }
}

/** PDF first page + page count, or null (older build, or the PDF cannot be read). */
export async function pdfThumbnail(path: string): Promise<{ uri: string; pages: number } | null> {
  if (typeof FileScanner?.pdfThumbnail !== 'function') return null;
  try {
    return await FileScanner.pdfThumbnail(path, 600);
  } catch {
    return null;
  }
}

export type ApkInfo = { label: string; version: string; packageName: string; installed: boolean; icon: string };

/** App name / version / icon of an APK file, or null (older build or unreadable). */
export async function apkInfo(path: string): Promise<ApkInfo | null> {
  if (typeof FileScanner?.apkInfo !== 'function') return null;
  try {
    return await FileScanner.apkInfo(path);
  } catch {
    return null;
  }
}

/** File count and first names inside a ZIP, or null. */
export async function zipPreview(path: string): Promise<{ count: number; names: string[] } | null> {
  if (typeof FileScanner?.zipPreview !== 'function') return null;
  try {
    return await FileScanner.zipPreview(path);
  } catch {
    return null;
  }
}

/** First lines of a text file (txt, csv, md...), read on the phone. Works on the current build. */
export function textPreview(path: string, maxChars = 700): string | null {
  try {
    const file = new File(`file://${path}`);
    if ((file.size ?? 0) === 0) return null;
    const handle = file.open();
    try {
      const bytes = handle.readBytesSync(Math.min(maxChars * 2, file.size ?? maxChars));
      const text = typeof TextDecoder === 'function' ? new TextDecoder().decode(bytes) : String.fromCharCode(...bytes); // plain ASCII fallback
      return text.slice(0, maxChars);
    } finally {
      handle.close();
    }
  } catch {
    return null;
  }
}

// ---- Previews, cached so the next cards are ready before they reach the top ----

const PDF_EXT = new Set(['pdf']);
const APK_EXT = new Set(['apk']);
const ARCHIVE_EXT = new Set(['zip', 'jar', 'rar', '7z', 'tar', 'gz', 'tgz', 'xz']);
const IMAGE_EXT = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif', 'bmp']);
const TEXT_EXT = new Set(['txt', 'csv', 'md', 'log', 'json', 'xml', 'srt', 'ini', 'html']);

export type FilePreview =
  | { kind: 'pdf'; uri: string; pages: number }
  | ({ kind: 'apk' } & ApkInfo)
  | { kind: 'archive'; count: number; names: string[] }
  | { kind: 'text'; text: string }
  | { kind: 'image'; uri: string };

const previews = new Map<string, FilePreview | null>();
const loading = new Map<string, Promise<FilePreview | null>>();

/** Preview already made for this file (instant), or undefined. */
export const cachedPreview = (path: string) => previews.get(path);

async function makePreview(path: string, ext: string): Promise<FilePreview | null> {
  if (PDF_EXT.has(ext)) {
    const r = await pdfThumbnail(path);
    return r && { kind: 'pdf', ...r };
  }
  if (APK_EXT.has(ext)) {
    const r = await apkInfo(path);
    return r && { kind: 'apk', ...r };
  }
  if (ARCHIVE_EXT.has(ext)) {
    const native = FileScanner;
    let r: { count: number; names: string[] } | null = null;
    if (typeof native?.archivePreview === 'function') r = await native.archivePreview(path).catch(() => null);
    else if (ext === 'zip' || ext === 'jar') r = await zipPreview(path);
    return r && { kind: 'archive', ...r };
  }
  if (IMAGE_EXT.has(ext)) return { kind: 'image', uri: `file://${path}` };
  if (TEXT_EXT.has(ext)) {
    const text = textPreview(path);
    return text ? { kind: 'text', text } : null;
  }
  return null;
}

/** Makes (once) and remembers the preview of a file. */
export function loadPreview(path: string, ext: string): Promise<FilePreview | null> {
  if (previews.has(path)) return Promise.resolve(previews.get(path) ?? null);
  let job = loading.get(path);
  if (!job) {
    job = makePreview(path, ext)
      .catch(() => null)
      .then((result) => {
        if (previews.size > 300) previews.delete(previews.keys().next().value!);
        previews.set(path, result);
        loading.delete(path);
        return result;
      });
    loading.set(path, job);
  }
  return job;
}
