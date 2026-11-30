CREATE TABLE `books` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`authors` text DEFAULT '[]' NOT NULL,
	`isbn` text,
	`total_pages` integer,
	`cover_url` text,
	`genres` text DEFAULT '[]' NOT NULL,
	`default_format` text DEFAULT 'physical' NOT NULL,
	`source` text DEFAULT 'manual' NOT NULL,
	`external_id` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `goals` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`year` integer NOT NULL,
	`books_target` integer NOT NULL,
	`pages_target` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `goals_year_unique` ON `goals` (`year`);--> statement-breakpoint
CREATE TABLE `readings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`book_id` integer NOT NULL,
	`status` text DEFAULT 'want_to_read' NOT NULL,
	`started_on` text,
	`finished_on` text,
	`rating` integer,
	`format` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`book_id`) REFERENCES `books`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `readings_book_idx` ON `readings` (`book_id`);--> statement-breakpoint
CREATE INDEX `readings_status_finished_idx` ON `readings` (`status`,`finished_on`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`reading_id` integer NOT NULL,
	`started_at` text NOT NULL,
	`time_zone` text NOT NULL,
	`utc_offset_min` integer NOT NULL,
	`start_page` integer,
	`end_page` integer,
	`duration_min` integer,
	`location` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`reading_id`) REFERENCES `readings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `sessions_started_at_idx` ON `sessions` (`started_at`);--> statement-breakpoint
CREATE INDEX `sessions_reading_idx` ON `sessions` (`reading_id`);