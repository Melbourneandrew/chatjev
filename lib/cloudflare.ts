import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database } from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    AI_GATEWAY_ID: string;
    AI: {
      models(params: { search: string; per_page: number }): Promise<
        Array<{
          name: string;
          properties?: Array<{ property_id: string; value: string }>;
        }>
      >;
      run(
        model: string,
        input: unknown,
        options: { gateway: { id: string } },
      ): Promise<{
        answers: Record<string, { choice: string; noul?: number }>;
      }>;
    };
  }
}
export async function bindings() {
  return (await getCloudflareContext({ async: true })).env;
}
