import type { Model } from "../models";
import type { Turn } from "../schema";
import type { Decide } from "./loop";

export function clefDecision(
  env: CloudflareEnv,
  model: Model,
  history: Turn[],
  prompt: string,
): Decide {
  return async (reply, allowed) => {
    const decision = await env.AI.run(
      "@cf/cloudflare/" + model,
      {
        model,
        state: {
          history,
          prompt,
          reply_so_far: reply,
          characters_written: reply.length,
          recent_characters: Array.from(reply.slice(-12), (char) =>
            char === " " ? "SPACE" : char === "\n" ? "NEWLINE" : char,
          ),
        },
        questions: {
          next: {
            type: "choice",
            criteria: allowed,
            instructions:
              "Compose a concise, helpful answer to prompt. Choose the next single character after reply_so_far. recent_characters names every trailing space and newline already emitted. Use SPACE once between words. Choose finish once the answer is complete.",
          },
        },
      },
      { gateway: { id: env.AI_GATEWAY_ID } },
    );
    return decision.answers.next.choice;
  };
}
