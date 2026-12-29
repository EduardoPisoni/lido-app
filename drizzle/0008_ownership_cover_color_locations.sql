CREATE TABLE `locations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
ALTER TABLE `books` ADD `ownership` text;--> statement-breakpoint
ALTER TABLE `books` ADD `cover_color` text;--> statement-breakpoint
ALTER TABLE `sessions` ADD `location_id` integer REFERENCES locations(id) ON DELETE set null;