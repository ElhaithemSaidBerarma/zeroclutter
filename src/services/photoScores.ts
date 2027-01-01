// Scores photos for the Duplicates and Blurry decks (tasks 6.5 / 6.6). Runs in small batches while the
// app is open, newest photos first, and picks up where it stopped. Everything stays on the phone.
import {
  blurryRows,
  duplicateCandidates,
  greyOf,
  saveScores,
  scoreProgress,
  syncPhotoIndex,
  unscoredIds,
} from '@/db/queries/photoScores';
import { BLURRY_BELOW, groupDuplicates, pickBest } from '@/utils/duplicates';

import { FileScanner } from '../../modules/file-scanner';

const BATCH = 100;

/** True on builds that have the 6.5 native functions. */
export const scoringSupported = () =>
  typeof FileScanner?.imageSignatures === 'function' && typeof FileScanner?.imageIndex === 'function';
/** Newer builds: 4 photos at a time + grey copies that confirm look-alikes (owner test 2026-12-24). */
const v2 = () => typeof FileScanner?.imageSignatures2 === 'function';

type Progress = { done: number; total: number; running: boolean };
const listeners = new Set<(p: Progress) => void>();
let running: Promise<void> | null = null;
let stopAsked = false;

export function onScoreProgress(listener: (p: Progress) => void): () => void {
  listeners.add(listener);
  listener({ ...scoreProgress(v2()), running: running !== null });
  return () => listeners.delete(listener);
}

const emit = () => {
  const p = { ...scoreProgress(v2()), running: running !== null };
  listeners.forEach((l) => l(p));
};

/** Starts (or joins) a scoring run. Safe to call often. */
export function startScoring(): Promise<void> {
  if (!scoringSupported()) return Promise.resolve();
  stopAsked = false;
  running ??= run().finally(() => {
    running = null;
    emit();
  });
  return running;
}

/** Every photo has been checked (the Blurry count is final). */
export const scoringDone = () => {
  const p = scoreProgress(v2());
  return p.total > 0 && p.done >= p.total;
};

export const stopScoring = () => {
  stopAsked = true;
};

async function run() {
  syncPhotoIndex(await FileScanner!.imageIndex());
  scoresVersion++;
  emit();
  while (!stopAsked) {
    const ids = unscoredIds(BATCH, v2());
    if (!ids.length) break;
    // A short pause between batches keeps taps and animations smooth.
    await new Promise<void>((r) => setTimeout(r, 150));
    // A failed call (not a single unreadable photo) leaves the batch for the next run.
    const scores = await (v2() ? FileScanner!.imageSignatures2!(ids) : FileScanner!.imageSignatures(ids)).catch(
      () => null,
    );
    if (!scores) break;
    saveScores(ids, scores);
    scoresVersion++;
    emit();
  }
}

const uriOf = (id: string) => `content://media/external/images/media/${id}`;

/** A photo as the decks need it (content uri works with the image component and deleting). */
export type ScoredItem = ReturnType<typeof duplicateCandidates>[number] & {
  uri: string;
  id: string;
  hash: string;
  sharpness: number;
};

export type DuplicateGroup = { photos: ScoredItem[]; best: ScoredItem; bytesToFree: number };

// Grouping reads every scored photo, so the result is kept until new scores arrive (owner: the screen froze
// on open and on back).
let scoresVersion = 0;
let cache: { version: number; groups: ScoredItem[][] } | null = null;

function allGroups(): ScoredItem[][] {
  if (cache?.version === scoresVersion) return cache.groups;
  const photos: ScoredItem[] = duplicateCandidates().map((p) => ({
    ...p,
    uri: uriOf(p.platformId),
    id: p.platformId,
    hash: p.hash ?? '',
    sharpness: p.sharpness ?? 0,
  }));
  const groups = groupDuplicates(photos, undefined, undefined, (p) => (v2() ? greyOf(p.platformId) : null));
  cache = { version: scoresVersion, groups };
  return groups;
}

/** Groups are ready without work (cached and still current). */
export const duplicatesCached = () => cache?.version === scoresVersion;

/** Look-alike groups, leaving out photos already decided (so a handled group disappears). */
export function duplicateGroups(decided: Set<string>): DuplicateGroup[] {
  return allGroups().flatMap((all) => {
    const photos = all.filter((p) => !decided.has(p.platformId));
    if (photos.length < 2) return [];
    const best = pickBest(photos);
    return [{ photos, best, bytesToFree: photos.reduce((s, p) => s + (p === best ? 0 : p.sizeBytes), 0) }];
  });
}

/** Same, after letting the screen draw first. */
export async function duplicateGroupsAsync(decided: Set<string>): Promise<DuplicateGroup[]> {
  await new Promise<void>((r) => setTimeout(r, 50));
  return duplicateGroups(decided);
}

/** Blurry photos, blurriest first (screenshots left out), read straight from the table. */
export function blurryItems() {
  return blurryRows(BLURRY_BELOW).map((p) => ({ ...p, uri: uriOf(p.platformId) }));
}
