import { allowedChoices, decodeChoice } from "./characters.ts";

export const maxReplyLength = 160;
export type Decide = (
  reply: string,
  choices: Record<string, string>,
) => Promise<string>;

async function untilAborted<T>(
  signal: AbortSignal,
  decision: Promise<T>,
): Promise<T> {
  let abort!: () => void;
  const cancelled = new Promise<never>((_, reject) => {
    abort = () => reject(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) abort();
  });
  try {
    return await Promise.race([decision, cancelled]);
  } finally {
    signal.removeEventListener("abort", abort);
  }
}

export async function* compose(decide: Decide, signal: AbortSignal) {
  let reply = "";
  while (reply.length < maxReplyLength) {
    signal.throwIfAborted();
    const choices = allowedChoices(reply);
    const choice = await untilAborted(signal, decide(reply, choices));
    const char = decodeChoice(choice, choices);
    if (char === null) return;
    reply += char;
    yield char;
  }
}
