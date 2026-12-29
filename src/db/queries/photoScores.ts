// photo_scores (tasks 6.5 / 6.6): look-alike hash + sharpness per photo, filled in batches.
import { and, asc, count, desc, eq, inArray, isNotNull, isNull, lt, ne, or } from 'drizzle-orm';

import { db } from '../client';
import { photoScores } from '../schema';

export type PhotoScore = typeof photoScores.$inferSelect;

export type IndexedPhoto = {
  id: string;
  modified: number;
  createdAt: number;
  size: number;
  width: number;
  height: number;
  screenshot: boolean;
};

/** Brings the table in line with the phone's photos: new or edited photos get re-scored, removed ones go. */
export function syncPhotoIndex(photos: IndexedPhoto[]) {
  const known = new Map(
    db
      .select({ id: photoScores.platformId, modified: photoScores.modifiedAt })
      .from(photoScores)
      .all()
      .map((r) => [r.id, r.modified]),
  );
  const seen = new Set<string>();
  db.transaction((tx) => {
    for (const p of photos) {
      seen.add(p.id);
      if (known.get(p.id) === p.modified) continue;
      const row = {
        platformId: p.id,
        modifiedAt: p.modified,
        createdAt: p.createdAt,
        sizeBytes: p.size,
        width: p.width,
        height: p.height,
        screenshot: p.screenshot,
        hash: null,
        sharpness: null,
        grey: null,
      };
      tx.insert(photoScores).values(row).onConflictDoUpdate({ target: photoScores.platformId, set: row }).run();
    }
    const gone = [...known.keys()].filter((id) => !seen.has(id));
    for (let i = 0; i < gone.length; i += 500) {
      tx.delete(photoScores)
        .where(inArray(photoScores.platformId, gone.slice(i, i + 500)))
        .run();
    }
  });
}

/**
 * Photos not scored yet, newest first. withGrey: the native build makes grey copies, so photos scored by the
 * first build (hash but no grey copy) are scored again once.
 */
export const unscoredIds = (limit: number, withGrey = false) =>
  db
    .select({ id: photoScores.platformId })
    .from(photoScores)
    .where(
      withGrey
        ? or(isNull(photoScores.hash), and(isNull(photoScores.grey), ne(photoScores.hash, '')))
        : isNull(photoScores.hash),
    )
    .orderBy(desc(photoScores.createdAt))
    .limit(limit)
    .all()
    .map((r) => r.id);

/** Saves scores; ids that couldn't be read get an empty hash so they aren't tried again. */
export function saveScores(ids: string[], scores: { id: string; hash: string; sharpness: number; grey?: string }[]) {
  const byId = new Map(scores.map((s) => [s.id, s]));
  db.transaction((tx) => {
    for (const id of ids) {
      const s = byId.get(id);
      tx.update(photoScores)
        .set({ hash: s?.hash ?? '', sharpness: s?.sharpness ?? null, grey: s?.grey ?? null })
        .where(eq(photoScores.platformId, id))
        .run();
    }
  });
}

export function scoreProgress(withGrey = false) {
  const total = db.select({ n: count() }).from(photoScores).get()?.n ?? 0;
  const left =
    db
      .select({ n: count() })
      .from(photoScores)
      .where(
        withGrey
          ? or(isNull(photoScores.hash), and(isNull(photoScores.grey), ne(photoScores.hash, '')))
          : isNull(photoScores.hash),
      )
      .get()?.n ?? 0;
  return { total, done: total - left };
}

/** Every scored photo. */
export const scoredPhotos = () =>
  db
    .select()
    .from(photoScores)
    .where(and(isNotNull(photoScores.hash), ne(photoScores.hash, '')))
    .all();

/** Light rows for grouping look-alikes: no grey copies (those are read only for close candidates). */
export const duplicateCandidates = () =>
  db
    .select({
      platformId: photoScores.platformId,
      createdAt: photoScores.createdAt,
      sizeBytes: photoScores.sizeBytes,
      width: photoScores.width,
      height: photoScores.height,
      hash: photoScores.hash,
      sharpness: photoScores.sharpness,
    })
    .from(photoScores)
    .where(and(isNotNull(photoScores.hash), ne(photoScores.hash, ''), eq(photoScores.screenshot, false)))
    .all();

/** One photo's 16x16 grey copy (null if scored by the first build). */
export const greyOf = (platformId: string) =>
  db.select({ grey: photoScores.grey }).from(photoScores).where(eq(photoScores.platformId, platformId)).get()?.grey ??
  null;

const blurryWhere = (below: number) =>
  and(
    isNotNull(photoScores.sharpness),
    ne(photoScores.hash, ''),
    eq(photoScores.screenshot, false),
    lt(photoScores.sharpness, below),
  );

/** Blurry photos straight from the table, blurriest first (fast: no grouping, no full list in JS). */
export const blurryRows = (below: number) =>
  db
    .select({
      platformId: photoScores.platformId,
      createdAt: photoScores.createdAt,
      sizeBytes: photoScores.sizeBytes,
      width: photoScores.width,
      height: photoScores.height,
    })
    .from(photoScores)
    .where(blurryWhere(below))
    .orderBy(asc(photoScores.sharpness))
    .all();
