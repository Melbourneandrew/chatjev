import type { Model } from "../models";
import type { Turn } from "../schema";
import { isRepeating, maxReplyLength } from "./loop.ts";
import { wordChoices } from "./words.ts";

const instructions = "Write a reply to the latest user in context. The draft is already printed. Each word option shows the end of the draft with one possible continuation. Read it aloud. Choose the most grammatical continuation that adds meaning. Use line breaks for verse and paragraph breaks for prose. Unless the user asks for brevity, linger on a concrete detail, then develop it further in a second paragraph or stanza. Choose finish once the reply is complete.";

export function prepareDecision(model: Model, history: Turn[], prompt: string, draft: string, bag: string[]) {
  const options = wordChoices(bag, draft);
  const criteria = Object.fromEntries(Object.entries(options).map(([key, delta]) =>
    [key, JSON.stringify(draft.slice(-28) + delta)]));
  if (draft) criteria.finish = "The requested reply is complete.";
  const conversation = history.filter(t => t.status === "complete" || (t.status === "limit" && t.reply))
    .slice(-8).map(t => ({ user: t.prompt, assistant: t.reply }));
  const input = { model, state: { conversation, user: prompt, draft },
    questions: { next: { type: "choice", instructions, criteria } } };
  return { input, options };
}

export async function decideStep(env: CloudflareEnv, model: Model, history: Turn[], prompt: string,
  draft: string, bag: string[]): Promise<{delta: string; status: Turn["status"]}> {
  const { input, options } = prepareDecision(model, history, prompt, draft, bag);
  const result = await env.AI.run("@cf/cloudflare/" + model, input, { gateway: { id: env.AI_GATEWAY_ID } });
  const key = result.answers.next.choice;
  if (key === "finish" && draft) return { delta: "", status: "complete" };
  if (!Object.hasOwn(options, key)) throw Error("Unavailable word choice");
  const delta = options[key].slice(0, maxReplyLength - draft.length);
  const text = draft + delta;
  return { delta, status: isRepeating(text) || text.length >= maxReplyLength ? "limit" : "writing" };
}
