import { bindings } from "./cloudflare";
import { and, eq, lt, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { turns, type Turn } from "./schema";

export async function transcript(id: string): Promise<Turn[]> {
  const db = drizzle((await bindings()).DB);
  await db
    .update(turns)
    .set({ status: "interrupted", ticket: null })
    .where(
      and(
        eq(turns.conversation, id),
        eq(turns.status, "writing"),
        lt(turns.touched, sql`unixepoch()-20`),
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
    .values({ ...turn, touched: Math.floor(Date.now() / 1000) })
    .onConflictDoNothing()
    .run();
  return result.meta.changes > 0;
}

// Atomically consume an in-memory browser ticket before allowing a paid call.
// The next ticket is delivered only to that same request's client.
export async function claimStep(requestId: string, ticket: string) {
  const db = drizzle((await bindings()).DB);
  const result = await db
    .update(turns)
    .set({
      ticket: null,
      decisions: sql`${turns.decisions}+1`,
      touched: sql`unixepoch()`,
    })
    .where(
      and(
        eq(turns.requestId, requestId),
        eq(turns.ticket, ticket),
        eq(turns.status, "writing"),
      ),
    )
    .run();
  if (!result.meta.changes) return;
  return db.select().from(turns).where(eq(turns.requestId, requestId)).get();
}
export async function updateStep(
  requestId: string,
  changes: Partial<
    Pick<typeof turns.$inferInsert, "ticket" | "status" | "plan" | "reply">
  >,
) {
  const db = drizzle((await bindings()).DB);
  const result = await db
    .update(turns)
    .set({ ...changes, touched: sql`unixepoch()` })
    .where(and(eq(turns.requestId, requestId), eq(turns.status, "writing")));
  return result.meta.changes > 0;
}
