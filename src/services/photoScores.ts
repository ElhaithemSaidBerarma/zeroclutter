// Scores photos for the Duplicates and Blurry decks (tasks 6.5 / 6.6). Runs in small batches while the
// app is open, newest photos first, and picks up where it stopped. Everything stays on the phone.
import { saveScores, scoredPhotos, scoreProgress, syncPhotoIndex, unscoredIds } from '@/db/queries/photoScores';
import { blurryPhotos, groupDuplicates, pickBest } from '@/utils/duplicates';

import { FileScanner } from '../../modules/file-scanner';

const BATCH = 100;

/** True on builds that have the 6.5 native functions. */
export const scoringSupported = () =>
  typeof FileScanner?.imageSignatures === 'function' && typeof FileScanner?.imageIndex === 'function';

type Progress = { done: number; total: number; running: boolean };
const listeners = new Set<(p: Progress) => void>();
let running: Promise<void> | null = null;
let stopAsked = false;

export function onScoreProgress(listener: (p: Progress) => void): () => void {
  listeners.add(listener);
  listener({ ...scoreProgress(), running: running !== null });
  return () => listeners.delete(listener);
}

const emit = () => {
  const p = { ...scoreProgress(), running: running !== null };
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

export const stopScoring = () => {
  stopAsked = true;
};

async function run() {
  syncPhotoIndex(await FileScanner!.imageIndex());
  emit();
  while (!stopAsked) {
    const ids = unscoredIds(BATCH);
    if (!ids.length) break;
    // A short pause between batches keeps taps and animations smooth.
    await new Promise<void>((r) => setTimeout(r, 150));
    // A failed call (not a single unreadable photo) leaves the batch for the next run.
    const scores = await FileScanner!.imageSignatures(ids).catch(() => null);
    if (!scores) break;
    saveScores(ids, scores);
    emit();
  }
}

/** A photo as the decks need it (content uri works with the image component and deleting). */
export type ScoredItem = ReturnType<typeof scoredPhotos>[number] & { uri: string };
const withUri = (p: ReturnType<typeof scoredPhotos>[number]): ScoredItem => ({
  ...p,
  uri: `content://media/external/images/media/${p.platformId}`,
});

export type DuplicateGroup = { photos: ScoredItem[]; best: ScoredItem; bytesToFree: number };

/** Look-alike groups, leaving out photos already decided (so a handled group disappears). */
export function duplicateGroups(decided: Set<string>): DuplicateGroup[] {
  const photos = scoredPhotos()
    .filter((p) => !decided.has(p.platformId) && !p.screenshot)
    .map((p) => ({ ...withUri(p), id: p.platformId, hash: p.hash ?? '', sharpness: p.sharpness ?? 0 }));
  return groupDuplicates(photos).map((group) => {
    const best = pickBest(group);
    return { photos: group, best, bytesToFree: group.reduce((s, p) => s + (p === best ? 0 : p.sizeBytes), 0) };
  });
}

/** Blurry photos, blurriest first. */
export function blurryItems(): ScoredItem[] {
  const photos = scoredPhotos().map((p) => ({
    ...withUri(p),
    id: p.platformId,
    hash: p.hash ?? '',
    sharpness: p.sharpness ?? -1,
  }));
  return blurryPhotos(photos);
}
