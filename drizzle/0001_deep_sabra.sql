CREATE TABLE `photo_scores` (
	`platform_id` text PRIMARY KEY NOT NULL,
	`modified_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	`size_bytes` integer DEFAULT 0 NOT NULL,
	`width` integer DEFAULT 0 NOT NULL,
	`height` integer DEFAULT 0 NOT NULL,
	`screenshot` integer DEFAULT false NOT NULL,
	`hash` text,
	`sharpness` real
);
--> statement-breakpoint
CREATE INDEX `photo_scores_sharpness` ON `photo_scores` (`sharpness`);--> statement-breakpoint
CREATE INDEX `photo_scores_created` ON `photo_scores` (`created_at`);