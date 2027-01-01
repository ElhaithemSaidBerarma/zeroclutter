// The few expo-file-system calls the app makes.
import { assetOfUri, DISK, files } from './library';

export class File {
  uri: string;
  constructor(...parts: (string | { uri: string })[]) {
    this.uri = parts.map((p) => (typeof p === 'string' ? p : p.uri)).join('/');
  }
  get size() {
    return assetOfUri(this.uri)?.size ?? files.find((f) => this.uri.endsWith(f.path))?.size ?? 0;
  }
  exists = false;
  parentDirectory = { uri: '' };
  textSync = () => '';
  write() {}
  delete() {}
}
export class Directory {
  exists = true;
  create() {}
  static pickDirectoryAsync = async () => null;
}
export const Paths = { totalDiskSpace: DISK.total, availableDiskSpace: DISK.available };
