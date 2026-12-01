import type { Model } from "../models";
import type { Turn } from "../schema";
import { allowedChoices, decodeChoice } from "./characters.ts";
import { isRepeating, maxReplyLength } from "./loop.ts";

import { layouts, wordChoices, writingProgress } from "./words.ts";

const units = [
  "km",
  "m",
  "cm",
  "mm",
  "miles",
  "feet",
  "kg",
  "g",
  "seconds",
  "minutes",
  "hours",
  "days",
  "years",
  "liters",
  "percent",
  "°C",
  "°F",
];
const formats = {
  integer:
    "A single exact integer between -100 and 100, with no unit, answers the question.",
  measurement:
    "The user wants an approximate positive physical quantity or percentage in one of the available units.",
  excerpt:
    "The user wants a phrase copied verbatim from the conversation or a selection from choices they supplied.",
  prose:
    "Compose original writing, a poem, a story, a paragraph, or an explanation in sentences.",
  text: "A short answer or character-based task such as ASCII art or spelling.",
};
function excerptCandidates(prompt: string, history: Turn[]) {
  const values = new Set<string>();
  for (const text of [
    prompt,
    ...history
      .slice()
      .reverse()
      .flatMap((t) => [t.reply, t.prompt]),
  ]) {
    for (const match of text.matchAll(/["“]([^"”]{1,160})["”]/g))
      values.add(match[1]);
    for (const phrase of text.split(/[:;\n]/).reverse()) {
      const words = Array.from(phrase.matchAll(/\S+/g));
      for (let width = Math.min(12, words.length); width >= 1; width--) {
        for (let start = 0; start + width <= words.length; start++) {
          const last = words[start + width - 1];
          const span = phrase.slice(
            words[start].index,
            last.index + last[0].length,
          );
          if (span.length <= 160) values.add(span);
          if (values.size >= 190) return Array.from(values);
        }
      }
    }
  }
  return Array.from(values);
}
type Result = { delta: string; plan: string; status: Turn["status"] };

export async function decideStep(
  env: CloudflareEnv,
  model: Model,
  history: Turn[],
  prompt: string,
  reply: string,
  plan: string,
): Promise<Result> {
  const state = {
    conversation: history
      .filter((t) => t.status === "complete")
      .map((t) => ({ user: t.prompt, assistant: t.reply })),
    user: prompt,
    draft: reply,
  };
  const choice = (instructions: string, criteria: Record<string, string>) => ({
    type: "choice",
    instructions,
    criteria,
  });
  async function ask(questions: Record<string, unknown>) {
    const result = await env.AI.run(
      "@cf/cloudflare/" + model,
      { model, state, questions },
      { gateway: { id: env.AI_GATEWAY_ID } },
    );
    return result.answers;
  }
  if (plan === "classify") {
    const answers = await ask({
      format: choice(
        "What form would directly answer the latest user request in context?",
        formats,
      ),
      layout: choice(
        "Which layout reflects the requested writing length and form? Choose short for a brief answer.",
        layouts,
      ),
      unit: choice(
        "For a measurement, choose a conventional unit for the requested answer.",
        Object.fromEntries([...units, "other"].map((u) => [u, u])),
      ),
    });
    const kind = answers.format?.choice;
    const unit = answers.unit?.choice;
    const next =
      kind === "prose"
        ? "prose:" +
          (Object.hasOwn(layouts, answers.layout?.choice)
            ? answers.layout.choice
            : "short")
        : kind === "excerpt"
          ? kind
          : kind === "integer"
            ? "integer"
            : kind === "measurement" && units.includes(unit)
              ? "unit:" + unit
              : "text";
    return { delta: "", plan: next, status: "writing" };
  }
  if (plan.startsWith("prose:")) {
    const progress = writingProgress(plan.slice(6), reply);
    const options = wordChoices(prompt, history.at(-1)?.reply ?? "", reply);
    if (progress.separator) options.break = progress.separator;
    const criteria = Object.fromEntries(
      Object.entries(options).map(([key, value]) => [
        key,
        JSON.stringify(reply.slice(-28) + value),
      ]),
    );
    criteria.spell =
      "Continue by spelling an unavailable word character by character.";
    if (progress.canFinish)
      criteria.finish = "The requested writing is complete.";
    const { next } = await ask({
      next: choice(
        "Write the piece requested by the user. The draft is already printed. Each option shows the end of the draft with one possible continuation. Read it aloud. Choose the most grammatical continuation that adds meaning, spelling unfamiliar words if needed. Use line breaks for verse and paragraph breaks for prose. Follow the requested length and finish once the piece is complete.",
        criteria,
      ),
    });
    if (next.choice === "finish" && criteria.finish)
      return { delta: "", status: "complete", plan };
    if (next.choice === "spell")
      return { delta: "", status: "writing", plan: "text" };
    if (!Object.hasOwn(options, next.choice))
      throw Error("Unknown writing choice");
    const chosen = options[next.choice];
    const progressAfter = writingProgress(plan.slice(6), reply + chosen);
    const separator = progressAfter.full ? (progressAfter.separator ?? "") : "";
    const delta = (chosen + separator).slice(0, maxReplyLength - reply.length);
    const draft = reply + delta;
    return {
      delta,
      plan,
      status:
        (progressAfter.full && progressAfter.canFinish) ||
        isRepeating(draft) ||
        draft.length >= maxReplyLength
          ? "limit"
          : "writing",
    };
  }
  if (plan !== "text") {
    const unit = plan.slice(5);
    const options =
      plan === "excerpt"
        ? excerptCandidates(prompt, history)
        : plan === "integer"
          ? Array.from({ length: 201 }, (_, i) => String(i - 100))
          : ["", "thousand", "million", "billion", "trillion"].flatMap(
              (scale) =>
                [
                  1, 1.5, 2, 3, 5, 7, 10, 15, 20, 30, 50, 70, 100, 150, 200,
                  300, 500, 700,
                ].map((n) => [n, scale, unit].filter(Boolean).join(" ")),
            );
    if (!options.length) return { delta: "", plan: "text", status: "writing" };
    const criteria: Record<string, string> = Object.fromEntries(
      options.map((v, i) => ["v" + i, v]),
    );
    const { answer } = await ask({
      answer: choice(
        plan === "excerpt"
          ? "Which supplied passage exactly answers the latest request? Preserve its spacing and punctuation. Choose other if no passage matches."
          : plan === "integer"
            ? "Choose the exact answer. Choose other if no option answers the user."
            : "Choose the closest reasonable approximate answer, in " +
              unit +
              ". Choose other if none is close.",
        { ...criteria, other: "No suitable answer" },
      ),
    });
    if (answer.choice === "other")
      return { delta: "", plan: "text", status: "writing" };
    if (!Object.hasOwn(criteria, answer.choice))
      throw Error("Unknown answer choice");
    const value = criteria[answer.choice];
    return {
      delta: plan.startsWith("unit:") ? "About " + value + "." : value,
      plan,
      status: "complete",
    };
  }
  const allowed = allowedChoices(reply);
  const answers = await ask({
    next: choice(
      "Continue the answer in the form and length the user requested. Each choice is the draft including ONE proposed next character. Which is the best beginning of the answer? Choose finish when the draft is sufficient.",
      Object.fromEntries(
        Object.keys(allowed).map((k) => [
          k,
          k === "finish"
            ? "Send the current draft"
            : JSON.stringify(reply + decodeChoice(k, allowed)),
        ]),
      ),
    ),
    ...(reply
      ? {
          done: {
            type: "noul",
            instructions:
              "Is the current draft already a complete answer to the latest user request? A partial word or partial number is incomplete.",
          },
        }
      : {}),
  });
  if ((answers.done?.noul ?? 0) > 0.8)
    return { delta: "", plan, status: "complete" };
  const char = decodeChoice(answers.next.choice, allowed);
  if (char === null) return { delta: "", plan, status: "complete" };
  const next = reply + char;
  return {
    delta: char,
    plan,
    status:
      isRepeating(next) || next.length >= maxReplyLength ? "limit" : "writing",
  };
}
