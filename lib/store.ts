import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database } from "@cloudflare/workers-types";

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
export type Turn = {
  position: number;
  prompt: string;
  reply: string;
  status: string;
};
export async function bindings() {
  return (await getCloudflareContext({ async: true })).env;
}
export async function transcript(id: string) {
  const { DB } = await bindings();
  return (
    await DB.prepare(
      "SELECT position, prompt, reply, CASE WHEN status='writing' AND started < unixepoch()-180 THEN 'interrupted' ELSE status END AS status FROM turns WHERE conversation=? ORDER BY position",
    )
      .bind(id)
      .all<Turn>()
  ).results;
}
