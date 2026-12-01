ALTER TABLE `turns` ADD `ticket` text;--> statement-breakpoint
ALTER TABLE `turns` ADD `plan` text DEFAULT 'classify' NOT NULL;--> statement-breakpoint
ALTER TABLE `turns` ADD `decisions` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `turns` ADD `touched` integer DEFAULT 0 NOT NULL;