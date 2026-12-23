CREATE TABLE `__new_goals` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`starts_on` text NOT NULL,
	`ends_on` text NOT NULL,
	`books_target` integer NOT NULL,
	`pages_target` integer
);
--> statement-breakpoint
INSERT INTO `__new_goals`("id", "starts_on", "ends_on", "books_target", "pages_target") SELECT "id", "year" || '-01-01', "year" || '-12-31', "books_target", "pages_target" FROM `goals`;--> statement-breakpoint
DROP TABLE `goals`;--> statement-breakpoint
ALTER TABLE `__new_goals` RENAME TO `goals`;
