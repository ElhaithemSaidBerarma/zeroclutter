// Storage map data (task 3.3): folder sizes from the native scanner, cached in folder_sizes, as a tree.
// One scan at a time; it keeps running when the Map screen is left, and listeners get live progress.
import { like } from 'drizzle-orm';

import { db } from '@/db/client';
import { getSetting, setSetting } from '@/db/queries/settings';
import { folderSizes } from '@/db/schema';

import { FileScanner } from '../../modules/file-scanner';
import { filesSupported, hasAllFilesAccess } from './files';

export type FolderNode = {
  path: string;
  name: string;
  bytes: number;
  fileCount: number;
  children: FolderNode[];
  /** Bytes of files directly in this folder (not in subfolders). */
  ownBytes: number;
};

/** quick: a fast first map from Android's index is saved (task 6.3); the full walk is still running. */
export type ScanState = { running: boolean; files: number; error?: boolean; quick?: boolean };

const SCAN_DEPTH = 3;
const SCANNED_AT_KEY = 'map.scannedAt';

export const storageRoot = () => (filesSupported() ? FileScanner!.storageRoot() : '');
export const canScan = () => filesSupported() && hasAllFilesAccess();
export const lastScanAt = () => Number(getSetting(SCANNED_AT_KEY) ?? 0) || null;

// ---- tree ----

/** Builds the folder tree under root from flat rows (each row's bytes include its subfolders). */
export function buildTree(root: string, rows: { path: string; bytes: number; fileCount: number }[]): FolderNode | null {
  const nodes = new Map<string, FolderNode>();
  for (const r of rows) {
    if (r.path !== root && !r.path.startsWith(`${root}/`)) continue;
    nodes.set(r.path, {
      path: r.path,
      name: r.path === root ? '' : r.path.slice(r.path.lastIndexOf('/') + 1),
      bytes: r.bytes,
      fileCount: r.fileCount,
      children: [],
      ownBytes: r.bytes,
    });
  }
  const top = nodes.get(root);
  if (!top) return null;
  for (const node of nodes.values()) {
    if (node === top) continue;
    const parent = nodes.get(node.path.slice(0, node.path.lastIndexOf('/')));
    if (parent) parent.children.push(node);
  }
  for (const node of nodes.values()) {
    node.children.sort((a, b) => b.bytes - a.bytes);
    node.ownBytes = Math.max(node.bytes - node.children.reduce((s, c) => s + c.bytes, 0), 0);
  }
  return top;
}

export function cachedTree(): FolderNode | null {
  const root = storageRoot();
  if (!root) return null;
  const rows = db
    .select()
    .from(folderSizes)
    .where(like(folderSizes.path, `${root}%`))
    .all();
  return buildTree(root, rows);
}

/** Finds a node by path in a tree. */
export function findNode(tree: FolderNode | null, path: string): FolderNode | null {
  if (!tree) return null;
  if (tree.path === path) return tree;
  for (const child of tree.children)
    if (path === child.path || path.startsWith(`${child.path}/`)) return findNode(child, path);
  return null;
}

// ---- scanning ----

type Listener = (state: ScanState) => void;
const listeners = new Set<Listener>();
let state: ScanState = { running: false, files: 0 };
const emit = (next: ScanState) => {
  state = next;
  listeners.forEach((l) => l(state));
};

export function subscribeScan(listener: Listener): () => void {
  listeners.add(listener);
  listener(state);
  return () => listeners.delete(listener);
}

/**
 * Scans `folder` (default: the whole storage) `depth` levels deep and saves the result, replacing the
 * old rows under that folder. Zooming into a folder deeper than the first scan rescans just that folder.
 */
export async function scanFolder(folder?: string, depth = SCAN_DEPTH): Promise<void> {
  if (!canScan() || state.running) return;
  const root = storageRoot();
  const target = folder ?? root;
  emit({ running: true, files: 0 });
  let quick = false;
  const sub = FileScanner!.addListener('onScanProgress', (p) => emit({ running: true, files: p.files, quick }));
  try {
    // Task 6.3: an instant first map from Android's media index, then the exact walk replaces it.
    if (typeof FileScanner!.folderSizesFast === 'function') {
      const fast = await FileScanner!.folderSizesFast(target, depth).catch(() => null);
      if (fast && fast.folders.length) {
        saveRows(target, fast.folders);
        quick = true;
        emit({ running: true, files: state.files, quick });
      }
    }
    const result = await FileScanner!.folderSizes(target, depth);
    if (result.cancelled) return;
    const now = new Date();
    saveRows(target, result.folders, now);
    if (target === root) setSetting(SCANNED_AT_KEY, String(now.getTime()));
    emit({ running: false, files: state.files });
  } catch {
    emit({ running: false, files: state.files, error: true });
  } finally {
    sub.remove();
    if (state.running) emit({ running: false, files: state.files });
  }
}

function saveRows(target: string, folders: { path: string; bytes: number; fileCount: number }[], now = new Date()) {
  db.transaction((tx) => {
    tx.delete(folderSizes)
      .where(like(folderSizes.path, `${target}/%`))
      .run();
    for (const f of folders) {
      tx.insert(folderSizes)
        .values({ path: f.path, bytes: f.bytes, fileCount: f.fileCount, scannedAt: now })
        .onConflictDoUpdate({
          target: folderSizes.path,
          set: { bytes: f.bytes, fileCount: f.fileCount, scannedAt: now },
        })
        .run();
    }
  });
}

export function cancelScan(): void {
  if (state.running && filesSupported()) FileScanner!.cancelScan();
}

// Folders at the deepest scanned level may hide subfolders; zooming into one rescans it once.
const rescanned = new Set<string>();

/** True the first time a folder without known subfolders is opened (then it is rescanned). */
export function needsDeeperScan(node: FolderNode): boolean {
  if (node.children.length > 0 || node.fileCount === 0 || rescanned.has(node.path)) return false;
  rescanned.add(node.path);
  return true;
}
