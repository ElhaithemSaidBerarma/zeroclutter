// Files (task 3.1): All files access, listing, and the folder-picker fallback. Android only.
import { Directory, File } from 'expo-file-system';
import { Platform } from 'react-native';

import { FileScanner, type ScannedFile } from '../../modules/file-scanner';

/** True on builds that have the 3.1 native functions (older dev builds only have trashMedia). */
export const filesSupported = () => Platform.OS === 'android' && typeof FileScanner?.listFiles === 'function';

export const hasAllFilesAccess = () => (filesSupported() ? FileScanner!.hasAllFilesAccess() : false);

/** Opens the system page; the caller re-checks hasAllFilesAccess when the app is active again. */
export const requestAllFilesAccess = () => (filesSupported() ? FileScanner!.requestAllFilesAccess() : false);

/** Where clutter usually lives. Missing folders are simply skipped by the scanner. */
export function defaultFileDirs(): string[] {
  if (!filesSupported()) return [];
  const root = FileScanner!.storageRoot();
  return [
    `${root}/Download`,
    `${root}/Documents`,
    `${root}/Android/media/com.whatsapp/WhatsApp/Media/WhatsApp Documents`,
    `${root}/WhatsApp/Media/WhatsApp Documents`,
    `${root}/Telegram`,
    `${root}/Android/media/org.telegram.messenger/Telegram`,
  ];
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
