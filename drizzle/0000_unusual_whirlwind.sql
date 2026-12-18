CREATE TABLE `choices` (
	`sender` text NOT NULL,
	`recipient` text NOT NULL,
	`decision` text NOT NULL,
	`contact` text,
	PRIMARY KEY(`sender`, `recipient`),
	FOREIGN KEY (`sender`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`recipient`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `recipient_idx` ON `choices` (`recipient`);--> statement-breakpoint
CREATE TABLE `members` (
	`owner` text NOT NULL,
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`avatar` integer NOT NULL,
	`active` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `members_owner_unique` ON `members` (`owner`);--> statement-breakpoint
CREATE TABLE `reviews` (
	`author` text NOT NULL,
	`film` text NOT NULL,
	`rating` real NOT NULL,
	`tags` text NOT NULL,
	`note` text NOT NULL,
	`edited` integer NOT NULL,
	PRIMARY KEY(`author`, `film`),
	FOREIGN KEY (`author`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `films_idx` ON `reviews` (`film`);