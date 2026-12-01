import { bindings } from "./cloudflare";
import { and, eq, lt, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { turns, type Turn } from "./schema";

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
      model: turns.model,
      status: turns.status,
    })
    .from(turns)
    .where(eq(turns.conversation, id))
    .orderBy(turns.position);
}

export async function insertTurn(turn: typeof turns.$inferInsert) {
  const db = drizzle((await bindings()).DB);
  const result = await db
    .insert(turns)
    .values(turn)
    .onConflictDoNothing()
    .run();
  return result.meta.changes > 0;
}

export async function saveReply(
  requestId: string,
  reply: string,
  status: Turn["status"],
) {
  const db = drizzle((await bindings()).DB);
  await db
    .update(turns)
    .set({ reply, status })
    .where(and(eq(turns.requestId, requestId), eq(turns.status, "writing")));
}
