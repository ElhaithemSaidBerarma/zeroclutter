// photo_scores (tasks 6.5 / 6.6): look-alike hash + sharpness per photo, filled in batches.
import { and, count, desc, eq, inArray, isNotNull, isNull, ne } from 'drizzle-orm';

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

/** Photos not scored yet, newest first. */
export const unscoredIds = (limit: number) =>
  db
    .select({ id: photoScores.platformId })
    .from(photoScores)
    .where(isNull(photoScores.hash))
    .orderBy(desc(photoScores.createdAt))
    .limit(limit)
    .all()
    .map((r) => r.id);

/** Saves scores; ids that couldn't be read get an empty hash so they aren't tried again. */
export function saveScores(ids: string[], scores: { id: string; hash: string; sharpness: number }[]) {
  const byId = new Map(scores.map((s) => [s.id, s]));
  db.transaction((tx) => {
    for (const id of ids) {
      const s = byId.get(id);
      tx.update(photoScores)
        .set({ hash: s?.hash ?? '', sharpness: s?.sharpness ?? null })
        .where(eq(photoScores.platformId, id))
        .run();
    }
  });
}

export function scoreProgress() {
  const total = db.select({ n: count() }).from(photoScores).get()?.n ?? 0;
  const left = db.select({ n: count() }).from(photoScores).where(isNull(photoScores.hash)).get()?.n ?? 0;
  return { total, done: total - left };
}

/** Every scored photo. */
export const scoredPhotos = () =>
  db
    .select()
    .from(photoScores)
    .where(and(isNotNull(photoScores.hash), ne(photoScores.hash, '')))
    .all();
