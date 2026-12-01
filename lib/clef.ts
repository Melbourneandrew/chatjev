const alphabet = [
  ...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)),
  "\n",
];
const characters = new Map(
  alphabet.map((char) => [
    char === " " ? "SPACE" : char === "\n" ? "NEWLINE" : char,
    char,
  ]),
);
const criteria = {
  ...Object.fromEntries(
    Array.from(characters, ([key, char]) => [
      key,
      `Append ${JSON.stringify(char)}`,
    ]),
  ),
  SPACE: "Append a space (ASCII 32).",
  NEWLINE: "Append a newline (ASCII 10).",
  finish: "The reply already fully answers the latest message.",
};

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

export async function* compose(
  env: CloudflareEnv,
  history: unknown,
  prompt: string,
  signal: AbortSignal,
) {
  let reply = "";
  while (reply.length < 160) {
    signal.throwIfAborted();
    const allowed = { ...criteria } as Record<string, string>;
    // Permit indentation and blank lines, but bound invisible runs.
    if ((reply.match(/\s+$/)?.[0].length ?? 0) >= 4) {
      delete allowed.SPACE;
      delete allowed.NEWLINE;
    }
    if (!reply) {
      delete allowed.SPACE;
      delete allowed.NEWLINE;
    }
    if (reply.endsWith(" ") && reply.slice(reply.lastIndexOf("\n") + 1).trim())
      delete allowed.SPACE;
    if (!reply.trim()) delete allowed.finish;
    const decision = await untilAborted(
      signal,
      env.AI.run(
        "@cf/cloudflare/clef-flash",
        {
          model: "clef-flash",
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
      ),
    );
    const choice = decision.answers?.next?.choice;
    if (!Object.hasOwn(allowed, choice))
      throw new Error("Clef selected an unavailable option.");
    if (choice === "finish" && reply.trim()) return;
    const char = characters.get(choice);
    if (char === undefined)
      throw new Error("Clef did not select a next character.");
    reply += char;
    yield char;
  }
}
