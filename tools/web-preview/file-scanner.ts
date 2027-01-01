// The Kotlin file-scanner module over the sample library.
import { files, folders, photos, removed, ROOT, uriOf, videos } from './library';

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const live = <T extends { id: string }>(list: T[]) => list.filter((a) => !removed.has(a.id));
const hex = (n: number) => Math.round(n).toString(16).padStart(2, '0');
const noise = (seed: number, i: number) => {
  const x = Math.sin(seed * 91.7 + i * 47.3) * 9973.1;
  return x - Math.floor(x);
};

/** Made-up look-alike signature: the same for every photo of a group, different for all others. */
const signature = (id: string) => {
  const a = photos.find((p) => p.id === id)!;
  const seed = a.group ? a.group * 1000 : Number(a.id);
  return {
    id,
    hash: Array.from({ length: 8 }, (_, i) => hex(noise(seed, i) * 255)).join(''),
    grey: Array.from({ length: 256 }, (_, i) => hex(30 + noise(seed, i + 50) * 200)).join(''),
    sharpness: a.blurry ? 12 + noise(Number(id), 1) * 30 : 220 + noise(Number(id), 2) * 400,
  };
};

export const FileScanner = {
  trashMedia: async (...lists: string[][]) => {
    lists.flat().forEach((id) => removed.add(id));
    return true;
  },
  hasAllFilesAccess: () => true,
  requestAllFilesAccess: () => true,
  storageRoot: () => ROOT,
  listFiles: async (_dirs: string[], ext: string[] | null, offset: number, limit: number) => {
    const list = files.filter((f) => !ext || ext.some((e) => f.name.endsWith(e)));
    return { files: list.slice(offset, offset + limit), total: list.length };
  },
  folderSizesFast: async () => ({ folders, cancelled: false }),
  folderSizes: async () => {
    await wait(400);
    return { folders, cancelled: false };
  },
  cancelScan() {},
  trashFiles: async (paths: string[]) => ({ cancelled: false, trashed: paths, deleted: [], failed: [] }),
  listMediaBySize: async (kind: 'photo' | 'video', offset: number, limit: number) => {
    const list = live(kind === 'photo' ? photos : videos).sort((a, b) => b.size - a.size);
    return { items: list.slice(offset, offset + limit).map((a) => ({ ...a, uri: uriOf(a) })), total: list.length };
  },
  openFile: async () => false,
  imageIndex: async () =>
    live(photos).map((a) => ({ ...a, modified: a.createdAt, screenshot: a.album === 'screenshots' })),
  imageSignatures: async (ids: string[]) => ids.map(signature),
  imageSignatures2: async (ids: string[]) => ids.map(signature),
  addListener: () => ({ remove() {} }),
};
