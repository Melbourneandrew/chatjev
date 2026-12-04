import type { Model } from "./models";
import { sql } from "drizzle-orm";
import {
  check,
  integer,
  primaryKey,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

export const turns = sqliteTable(
  "turns",
  {
    conversation: text().notNull(),
    position: integer().notNull(),
    requestId: text("request_id").notNull().unique(),
    model: text().$type<Model>().notNull().default("clef-flash"),
    ticket: text(),
    bag: text("word_bag", { mode: "json" }).$type<string[]>(),
    plan: text().notNull().default("classify"),
    decisions: integer().notNull().default(0),
    rateLimited: integer("rate_limited", { mode: "boolean" }).notNull().default(false),
    touched: integer().notNull().default(0),
    prompt: text().notNull(),
    reply: text().notNull().default(""),
    status: text({ enum: ["writing", "complete", "interrupted", "limit"] })
      .notNull()
      .default("writing"),
    started: integer()
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    primaryKey({ columns: [t.conversation, t.position] }),
    check(
      "nano_id",
      sql`length(${t.conversation}) = 21 AND ${t.conversation} NOT GLOB '*[^A-Za-z0-9_-]*'`,
    ),
    check(
      "turn_status",
      sql`${t.status} IN ('writing','complete','interrupted','limit')`,
    ),
  ],
);
export type Turn = Pick<
  typeof turns.$inferSelect,
  "model" | "position" | "prompt" | "reply" | "status" | "rateLimited"
>;
