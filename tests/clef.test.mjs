import assert from "node:assert/strict";
import test from "node:test";
import { decideStep } from "../lib/agent/clef.ts";
import { isRepeating } from "../lib/agent/loop.ts";
import { browserReply } from "../lib/browser-reply.ts";
function model(run) {
  return { AI_GATEWAY_ID: "default", AI: { run } };
}
test("one browser step makes one model call, retaining whitespace and completed context", async () => {
  let calls = 0;
  const env = model(async (id, { state, questions }) => {
    calls++;
    assert.equal(id, "@cf/cloudflare/clef-omni");
    assert.deepEqual(state.conversation, [
      { user: "Earlier", assistant: "42" },
    ]);
    assert.equal(state.draft, "A ");
    assert.equal(questions.next.criteria.B, JSON.stringify("A B"));
    return { answers: { next: { choice: "B" }, done: { noul: 0.01 } } };
  });
  const result = await decideStep(
    env,
    "clef-omni",
    [
      { prompt: "Earlier", reply: "42", status: "complete" },
      { status: "interrupted" },
    ],
    "Copy A B",
    "A ",
    "text",
  );
  assert.equal(calls, 1);
  assert.equal(result.delta, "B");
  assert.equal(result.status, "writing");
});
test("completion assessment can finish even when the character choice continues", async () => {
  const env = model(async () => ({
    answers: { next: { choice: "." }, done: { noul: 0.99 } },
  }));
  assert.equal(
    (await decideStep(env, "clef", [], "6 times 7?", "42", "text")).status,
    "complete",
  );
});
test("rejects invalid choices and detects repetitive output", async () => {
  const env = model(async () => ({ answers: { next: { choice: "SPACE" } } }));
  await assert.rejects(
    decideStep(env, "clef", [], "Hi", "", "text"),
    /unavailable/,
  );
  assert.equal(isRepeating("A A A A A "), true);
  assert.equal(isRepeating("Hello."), false);
});
test("aborting the browser driver prevents another decision request", async (t) => {
  const controller = new AbortController();
  const methods = [];
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    methods.push(options.method);
    if (options.method === "POST") controller.abort();
    return Response.json({ delta: "A", status: "writing", ticket: "another" });
  });
  const response = browserReply(
    { requestId: "test", model: "clef", ticket: "initial" },
    controller.signal,
  );
  await response.text();
  assert.deepEqual(methods, ["POST", "DELETE"]);
});

test("a prose step can continue a paragraph and respects the output budget", async () => {
  const env = model(async (_, { questions }) => {
    const [key] = Object.entries(questions.next.criteria).find(
      ([, candidate]) => candidate.endsWith(' frost"'),
    );
    return { answers: { next: { choice: key } } };
  });
  const first = await decideStep(
    env,
    "clef-flash",
    [],
    "winter frost",
    "The",
    "prose:short",
  );
  assert.equal(first.delta, " frost");
  assert.equal(first.status, "writing");
  const { maxReplyLength } = await import("../lib/agent/loop.ts");
  const draft = "x".repeat(maxReplyLength - 2) + "y";
  const last = await decideStep(
    env,
    "clef-flash",
    [],
    "winter frost",
    draft,
    "prose:short",
  );
  assert.equal((draft + last.delta).length, maxReplyLength);
  assert.equal(last.status, "limit");
});

test("two-paragraph writing offers a break before it offers to finish", async () => {
  const { writingProgress } = await import("../lib/agent/words.ts");
  const sentence = "We walked down the quiet street toward home.";
  assert.deepEqual(writingProgress("pair", sentence), {
    full: false,
    canFinish: false,
    separator: "\n\n",
  });
  assert.equal(writingProgress("pair", sentence + "\n\n").canFinish, false);
  assert.equal(
    writingProgress("pair", sentence + "\n\n" + sentence).canFinish,
    true,
  );
  assert.equal(
    writingProgress("couplet", "A bird sings above the cold stream").full,
    true,
  );
});
