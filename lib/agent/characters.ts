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
const basic = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.,!?;:'-\"";
export function allowedChoices(
  reply: string,
  fullAlphabet = false,
): Record<string, string> {
  const allowed = Object.fromEntries(
    [...characters].filter(([key]) => fullAlphabet || basic.includes(key)),
  );
  allowed.SPACE = "space";
  allowed.NEWLINE = "newline";
  allowed.finish = "end of answer";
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
  return allowed;
}
export function decodeChoice(choice: string, allowed: Record<string, string>) {
  if (!Object.hasOwn(allowed, choice))
    throw new Error("Model selected an unavailable option.");
  if (choice === "finish") return null;
  const character = characters.get(choice);
  if (character === undefined) throw new Error("Unrecognized character.");
  return character;
}
