import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database } from "@cloudflare/workers-types";

import { and, eq, lt, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { turns, type Turn } from "./schema";

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    AI_GATEWAY_ID: string;
    AI: {
      run(
        model: string,
        input: unknown,
        options: { gateway: { id: string } },
      ): Promise<{
        answers: { next: { choice: string } };
      }>;
    };
  }
}
export async function bindings() {
  return (await getCloudflareContext({ async: true })).env;
}
export async function transcript(id: string): Promise<Turn[]> {
  const db = drizzle((await bindings()).DB);
  await db
    .update(turns)
    .set({ status: "interrupted" })
    .where(
      and(
        eq(turns.conversation, id),
        eq(turns.status, "writing"),
        lt(turns.started, sql`unixepoch()-135`),
      ),
    );
  return db
    .select({
      position: turns.position,
      prompt: turns.prompt,
      reply: turns.reply,
      status: turns.status,
    })
    .from(turns)
    .where(eq(turns.conversation, id))
    .orderBy(turns.position);
}
