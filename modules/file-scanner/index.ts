import { requireOptionalNativeModule } from 'expo';

type FileScannerModule = {
  /** Android 11+: one system dialog to move these MediaStore ids to the trash. true = allowed, false = cancelled. */
  trashMedia(imageIds: string[], videoIds: string[]): Promise<boolean>;
};

/** null until the app is rebuilt with this module (and always null on iPhone). */
export const FileScanner = requireOptionalNativeModule<FileScannerModule>('FileScanner');
