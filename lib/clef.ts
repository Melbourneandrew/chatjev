const alphabet = [
  ...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)),
  "\n",
];
const characters = new Map(
  alphabet.map((char) => [`ascii_${char.charCodeAt(0)}`, char]),
);
const criteria = {
  ...Object.fromEntries(
    Array.from(characters, ([key, char]) => [
      key,
      `Append ${JSON.stringify(char)}`,
    ]),
  ),
  finish: "The reply already fully answers the latest message.",
};

export async function* compose(
  env: CloudflareEnv,
  history: unknown,
  prompt: string,
  signal: AbortSignal,
) {
  let reply = "";
  while (reply.length < 160) {
    signal.throwIfAborted();
    const decision = await env.AI.run(
      "@cf/cloudflare/clef",
      {
        model: "clef",
        state: { history, prompt, reply_so_far: reply },
        questions: {
          next: {
            type: "choice",
            criteria,
            instructions:
              "Compose a concise, helpful answer to prompt. Choose the very next character immediately after reply_so_far, including spaces between words. Choose finish once the answer is complete.",
          },
        },
      },
      { gateway: { id: env.AI_GATEWAY_ID } },
    );
    const choice = decision.answers?.next?.choice;
    if (choice === "finish" && reply.trim()) return;
    const char = characters.get(choice);
    if (char === undefined)
      throw new Error("Clef did not select a next character.");
    reply += char;
    yield char;
  }
}
