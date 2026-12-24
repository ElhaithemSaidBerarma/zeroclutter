// Database tables (docs/PLAN.md "Data model sketch"). After changing this file run:
//   npm run db:generate
// which writes a new migration into drizzle/ and rebuilds src/db/migrations.ts.
import { sql } from 'drizzle-orm';
import { index, integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

const now = sql`(unixepoch() * 1000)`;
const timestamp = (name: string) => integer(name, { mode: 'timestamp_ms' });

/** One row per photo, video or file found by the scanners. */
export const items = sqliteTable(
  'items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    source: text('source', { enum: ['photo', 'video', 'file'] }).notNull(),
    /** MediaLibrary asset id (photos/videos). */
    platformId: text('platform_id'),
    /** File path (files) or media uri. Never leaves the phone. */
    path: text('path'),
    mime: text('mime'),
    sizeBytes: integer('size_bytes').notNull().default(0),
    createdAt: timestamp('created_at'),
    modifiedAt: timestamp('modified_at'),
    albumOrFolder: text('album_or_folder'),
    sourceApp: text('source_app'),
    durationS: real('duration_s'),
    width: integer('width'),
    height: integer('height'),
  },
  (t) => [
    uniqueIndex('items_source_platform_id').on(t.source, t.platformId),
    index('items_size').on(t.sizeBytes),
    index('items_created').on(t.createdAt),
  ],
);

/** Saved filters that build each stack. */
export const decks = sqliteTable('decks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  type: text('type').notNull(), // month / screenshots / big_videos / whatsapp / files / duplicates...
  filterJson: text('filter_json').notNull().default('{}'),
  isPro: integer('is_pro', { mode: 'boolean' }).notNull().default(false),
});

/** What the user swiped, one row per item. Kept items are hidden from future decks. */
export const decisions = sqliteTable(
  'decisions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    itemId: integer('item_id')
      .notNull()
      .references(() => items.id, { onDelete: 'cascade' }),
    decision: text('decision', { enum: ['keep', 'delete', 'unsure'] }).notNull(),
    decidedAt: timestamp('decided_at').notNull().default(now),
    deckId: integer('deck_id').references(() => decks.id, { onDelete: 'set null' }),
  },
  (t) => [uniqueIndex('decisions_item').on(t.itemId), index('decisions_decision').on(t.decision)],
);

/** The bin before the final confirm. Nothing is deleted until the user confirms in the Bin. */
export const pendingDeletes = sqliteTable(
  'pending_deletes',
  {
    itemId: integer('item_id')
      .primaryKey()
      .references(() => items.id, { onDelete: 'cascade' }),
    queuedAt: timestamp('queued_at').notNull().default(now),
    status: text('status', { enum: ['queued', 'deleted', 'restored'] })
      .notNull()
      .default('queued'),
  },
  (t) => [index('pending_deletes_status').on(t.status)],
);

/** Powers stats, streaks and the share card. */
export const sessions = sqliteTable('sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  startedAt: timestamp('started_at').notNull().default(now),
  endedAt: timestamp('ended_at'),
  reviewedCount: integer('reviewed_count').notNull().default(0),
  deletedCount: integer('deleted_count').notNull().default(0),
  bytesFreed: integer('bytes_freed').notNull().default(0),
});

/** Key/value settings: swipe direction, daily free-delete counter... */
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

/** Storage map cache. */
export const folderSizes = sqliteTable('folder_sizes', {
  path: text('path').primaryKey(),
  bytes: integer('bytes').notNull().default(0),
  fileCount: integer('file_count').notNull().default(0),
  scannedAt: timestamp('scanned_at').notNull().default(now),
});

/** One row per day, for the Zitouna garden streak. */
export const streakDays = sqliteTable('streak_days', {
  date: text('date').primaryKey(), // YYYY-MM-DD, local time
  swipes: integer('swipes').notNull().default(0),
  bytesFreed: integer('bytes_freed').notNull().default(0),
  goalMet: integer('goal_met', { mode: 'boolean' }).notNull().default(false),
});

/** Zitouna trees: the current one and past ones. */
export const trees = sqliteTable('trees', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  stage: integer('stage').notNull().default(1), // 1..7
  startedAt: timestamp('started_at').notNull().default(now),
  endedAt: timestamp('ended_at'),
  status: text('status', { enum: ['growing', 'grown', 'dried'] })
    .notNull()
    .default('growing'),
});

/** Sent local notifications, for the back-off rule (D11). */
export const notificationLog = sqliteTable('notification_log', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  sentAt: timestamp('sent_at').notNull().default(now),
  type: text('type').notNull(),
  opened: integer('opened', { mode: 'boolean' }).notNull().default(false),
});

/** Tasks 6.5 / 6.6: one row per photo with its look-alike hash and sharpness, for the Duplicates and Blurry decks. */
export const photoScores = sqliteTable(
  'photo_scores',
  {
    platformId: text('platform_id').primaryKey(), // MediaStore id
    modifiedAt: integer('modified_at').notNull(), // ms; re-hash when it changes
    createdAt: integer('created_at').notNull(), // ms
    sizeBytes: integer('size_bytes').notNull().default(0),
    width: integer('width').notNull().default(0),
    height: integer('height').notNull().default(0),
    screenshot: integer('screenshot', { mode: 'boolean' }).notNull().default(false),
    hash: text('hash'), // 16 hex chars, null until scored
    sharpness: real('sharpness'),
    grey: text('grey'), // 16x16 grey copy, 512 hex chars (signature v2)
  },
  (t) => [index('photo_scores_sharpness').on(t.sharpness), index('photo_scores_created').on(t.createdAt)],
);

export type Item = typeof items.$inferSelect;
export type NewItem = typeof items.$inferInsert;
export type Decision = typeof decisions.$inferSelect;
export type DecisionValue = Decision['decision'];
