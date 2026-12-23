import { requireOptionalNativeModule, type EventSubscription } from 'expo';

export type ScannedFile = {
  name: string;
  path: string;
  size: number;
  mime: string | null;
  /** ms since epoch */
  modified: number;
  /** WhatsApp, Telegram, Download, Documents, Camera, or the parent folder name */
  sourceApp: string;
};

export type FolderSize = { path: string; bytes: number; fileCount: number };

export type ScanProgress = { files: number; path: string; done?: boolean };

export type TrashFilesResult = {
  cancelled: boolean;
  /** moved to the system trash (restorable) */
  trashed: string[];
  /** not known to the media store, deleted */
  deleted: string[];
  failed: string[];
};

export type SizedMedia = {
  id: string;
  uri: string;
  size: number;
  width: number;
  height: number;
  createdAt: number;
  durationS: number | null;
};

type FileScannerModule = {
  /** Android 11+: one system dialog to move these MediaStore ids to the trash. true = allowed, false = cancelled. */
  trashMedia(imageIds: string[], videoIds: string[]): Promise<boolean>;
  hasAllFilesAccess(): boolean;
  /** Opens the "All files access" settings page; re-check hasAllFilesAccess when the app comes back. */
  requestAllFilesAccess(): boolean;
  storageRoot(): string;
  /** Biggest first. The full list is cached natively for a minute, so paging is cheap. */
  listFiles(
    dirs: string[],
    extensions: string[] | null,
    offset: number,
    limit: number,
  ): Promise<{ files: ScannedFile[]; total: number }>;
  folderSizes(root: string, depth: number): Promise<{ folders: FolderSize[]; cancelled: boolean }>;
  cancelScan(): void;
  trashFiles(paths: string[]): Promise<TrashFilesResult>;
  /** Photos or videos from MediaStore, biggest first. */
  listMediaBySize(
    kind: 'photo' | 'video',
    offset: number,
    limit: number,
  ): Promise<{ items: SizedMedia[]; total: number }>;
  /** Opens the file with the system viewer (chooser). Next native build. */
  openFile(path: string, mime: string | null): Promise<boolean>;
  /** First page as a cached PNG + page count. Next native build. */
  pdfThumbnail(path: string, width: number): Promise<{ uri: string; pages: number }>;
  /** APK name, version, icon PNG and whether it is already installed. Next native build. */
  apkInfo(path: string): Promise<{ label: string; version: string; packageName: string; installed: boolean; icon: string }>;
  /** File count and first names inside a ZIP. Next native build. */
  zipPreview(path: string): Promise<{ count: number; names: string[] }>;
  /** File count and first names inside zip/rar/7z/tar archives. Next native build. */
  archivePreview(path: string): Promise<{ count: number; names: string[] }>;
  addListener(event: 'onScanProgress', listener: (progress: ScanProgress) => void): EventSubscription;
};

/** null until the app is rebuilt with this module (and always null on iPhone). */
export const FileScanner = requireOptionalNativeModule<FileScannerModule>('FileScanner');
