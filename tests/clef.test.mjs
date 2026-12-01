import assert from "node:assert/strict";
import test from "node:test";
import { compose } from "../lib/agent/loop.ts";
import { clefDecision } from "../lib/agent/clef.ts";

test("serializes spaces and newlines explicitly for the next Clef decision", async () => {
  const choices = ["A", "SPACE", "NEWLINE", "SPACE", "SPACE", "B", "finish"];
  const expected = ["", "A", "A ", "A \n", "A \n ", "A \n  ", "A \n  B"];
  let step = 0;
  const env = {
    AI_GATEWAY_ID: "default",
    AI: {
      async run(model, input) {
        const { state, questions } = JSON.parse(JSON.stringify(input));
        assert.equal(model, "@cf/cloudflare/clef-omni");
        assert.equal(input.model, "clef-omni");
        assert.equal(state.reply_so_far, expected[step]);
        assert.deepEqual(state.recent_characters, choices.slice(0, step));
        assert.equal(state.characters_written, step);
        if (step === 5) {
          assert.ok(!("SPACE" in questions.next.criteria));
          assert.ok(!("NEWLINE" in questions.next.criteria));
        }
        const choice = choices[step++];
        assert.ok(Object.hasOwn(questions.next.criteria, choice));
        return { answers: { next: { choice } } };
      },
    },
  };
  let reply = "";
  for await (const char of compose(
    clefDecision(env, "clef-omni", [], "test"),
    new AbortController().signal,
  ))
    reply += char;
  assert.equal(reply, "A \n  B");
});

test("aborts a pending decision without waiting for the provider", async () => {
  const controller = new AbortController();
  const result = compose(() => new Promise(() => {}), controller.signal).next();
  controller.abort();
  await assert.rejects(result, { name: "AbortError" });
});

test("rejects a character outside the allowed choices", async () => {
  await assert.rejects(
    compose(async () => "SPACE", new AbortController().signal).next(),
    /unavailable option/,
  );
});
