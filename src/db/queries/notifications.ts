// notification_log (task 4.4): one row per notification that was shown, for the back-off rule (D11).
import { and, desc, eq } from 'drizzle-orm';

import { db } from '../client';
import { notificationLog } from '../schema';

/** Newest first. */
export const recentLog = (limit = 10) =>
  db.select().from(notificationLog).orderBy(desc(notificationLog.sentAt)).limit(limit).all();

export const logSent = (type: string, sentAt: Date, opened = false) =>
  db.insert(notificationLog).values({ type, sentAt, opened }).run();

/** Marks the row for this notification opened, or adds it when it wasn't logged yet. */
export function logOpened(type: string, sentAt: Date) {
  const where = and(eq(notificationLog.type, type), eq(notificationLog.sentAt, sentAt));
  const row = db.select().from(notificationLog).where(where).get();
  if (row) db.update(notificationLog).set({ opened: true }).where(where).run();
  else logSent(type, sentAt, true);
}
