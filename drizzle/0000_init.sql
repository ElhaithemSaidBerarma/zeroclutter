CREATE TABLE `decisions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`item_id` integer NOT NULL,
	`decision` text NOT NULL,
	`decided_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`deck_id` integer,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`deck_id`) REFERENCES `decks`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `decisions_item` ON `decisions` (`item_id`);--> statement-breakpoint
CREATE INDEX `decisions_decision` ON `decisions` (`decision`);--> statement-breakpoint
CREATE TABLE `decks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`type` text NOT NULL,
	`filter_json` text DEFAULT '{}' NOT NULL,
	`is_pro` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE `folder_sizes` (
	`path` text PRIMARY KEY NOT NULL,
	`bytes` integer DEFAULT 0 NOT NULL,
	`file_count` integer DEFAULT 0 NOT NULL,
	`scanned_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`source` text NOT NULL,
	`platform_id` text,
	`path` text,
	`mime` text,
	`size_bytes` integer DEFAULT 0 NOT NULL,
	`created_at` integer,
	`modified_at` integer,
	`album_or_folder` text,
	`source_app` text,
	`duration_s` real,
	`width` integer,
	`height` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `items_source_platform_id` ON `items` (`source`,`platform_id`);--> statement-breakpoint
CREATE INDEX `items_size` ON `items` (`size_bytes`);--> statement-breakpoint
CREATE INDEX `items_created` ON `items` (`created_at`);--> statement-breakpoint
CREATE TABLE `notification_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`sent_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`type` text NOT NULL,
	`opened` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE `pending_deletes` (
	`item_id` integer PRIMARY KEY NOT NULL,
	`queued_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	FOREIGN KEY (`item_id`) REFERENCES `items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `pending_deletes_status` ON `pending_deletes` (`status`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`started_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`ended_at` integer,
	`reviewed_count` integer DEFAULT 0 NOT NULL,
	`deleted_count` integer DEFAULT 0 NOT NULL,
	`bytes_freed` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `streak_days` (
	`date` text PRIMARY KEY NOT NULL,
	`swipes` integer DEFAULT 0 NOT NULL,
	`bytes_freed` integer DEFAULT 0 NOT NULL,
	`goal_met` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE `trees` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`stage` integer DEFAULT 1 NOT NULL,
	`started_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`ended_at` integer,
	`status` text DEFAULT 'growing' NOT NULL
);
