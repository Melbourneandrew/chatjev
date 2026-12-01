CREATE TABLE `turns` (
	`conversation` text NOT NULL,
	`position` integer NOT NULL,
	`request_id` text NOT NULL,
	`prompt` text NOT NULL,
	`reply` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'writing' NOT NULL,
	`started` integer DEFAULT (unixepoch()) NOT NULL,
	PRIMARY KEY(`conversation`, `position`),
	CONSTRAINT "nano_id" CHECK(length("turns"."conversation") = 21 AND "turns"."conversation" NOT GLOB '*[^A-Za-z0-9_-]*'),
	CONSTRAINT "turn_status" CHECK("turns"."status" IN ('writing','complete','interrupted','limit'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `turns_request_id_unique` ON `turns` (`request_id`);