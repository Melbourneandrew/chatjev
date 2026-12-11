import assert from "node:assert/strict";
import test from "node:test";
import { decideStep } from "../lib/agent/clef.ts";
import { isRepeating } from "../lib/agent/loop.ts";
import { browserReply } from "../lib/browser-reply.ts";
function model(run) {
  return { AI_GATEWAY_ID: "default", AI: { run } };
}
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

import { prepareDecision } from "../lib/agent/clef.ts";
import { sampleBag } from "../lib/agent/words.ts";
test("quantities, arithmetic, copying and stories start with the same 220 single words", () => {
  const bag = sampleBag();
  assert.equal(new Set(bag).size, 100);
  assert.notDeepEqual(bag, sampleBag());
  let previous;
  for (const prompt of ["How far away is the sun?", "6 times 7?", "Repeat exactly: A B", "Tell a story"]) {
    const { input, options } = prepareDecision("clef-flash", [], prompt, "", bag);
    assert.deepEqual(Object.keys(input.questions), ["next"]);
    assert.equal(Object.keys(options).length, 220);
    assert.ok(Object.values(options).every(w => /^[a-z]+$/i.test(w)));
    if (previous) assert.deepEqual(options, previous);
    previous = options;
  }
});
test("every step sees history and exact draft, appends one choice, or finishes", async () => {
  const bag = sampleBag();
  const history = [{status:"limit",prompt:"Earlier",reply:"One"}];
  let key = "w_the";
  const env = model(async (_, {state, questions}) => {
    assert.equal(state.draft, "Light ");
    assert.deepEqual(state.conversation, [{user:"Earlier",assistant:"One"}]);
    assert.ok(!questions.next.criteria.w_light);
    return {answers:{next:{choice:key}}};
  });
  const step = () => decideStep(env,"clef-flash",history,"Continue","Light ",bag);
  assert.deepEqual(await step(), {delta:"the",status:"writing"});
  key = "finish";
  assert.equal((await step()).status,"complete");
  key = "unit:km";
  await assert.rejects(step(), /Unavailable/);
  assert.ok(isRepeating("A A A A A "));
});
test("the same bag survives draft changes and the character cap still holds", async () => {
  const bag = sampleBag();
  const input = (draft) => prepareDecision("clef-flash", [], "Sun?", draft, bag).options;
  const first = input("");
  const later = input("The");
  assert.equal(Object.keys(first).filter(k => k !== "w_the" && !(k in later)).length, 0);
  assert.equal(later.w_the, undefined);
  const { maxReplyLength } = await import("../lib/agent/loop.ts");
  const draft = "x".repeat(maxReplyLength - 1);
  const env = model(async () => ({answers:{next:{choice:"w_the"}}}));
  const result = await decideStep(env,"clef-flash",[],"Sun?",draft,bag);
  assert.equal(result.status,"limit");
  assert.equal((draft + result.delta).length,maxReplyLength);
});

test("every starting menu has 32 number words, 88 other fixed words, and 100 distinct sampled words", async () => {
  const { wordChoices } = await import("../lib/agent/words.ts");
  const fixed = Object.keys(wordChoices([], ""));
  assert.equal(fixed.length, 120);
  const numbers = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion".split(" ");
  assert.ok(numbers.every(w => fixed.includes("w_" + w)));
  const bag = sampleBag();
  assert.equal(new Set(bag).size, 100);
  assert.ok(bag.every(w => !fixed.includes("w_" + w)));
  assert.equal(Object.keys(wordChoices(bag, "")).length, 220);
});

test("the story vocabulary keeps ordinary nouns and omits corpus artifacts", async () => {
  const { bagVocabulary, wordChoices } = await import("../lib/agent/words.ts");
  const menu = wordChoices(bagVocabulary, "");
  assert.equal(Object.keys(menu).length, 120 + bagVocabulary.length);
  assert.ok(bagVocabulary.includes("gnu"));
  for (const token of ["trembl", "pdt", "wv", "crm"]) {
    assert.equal(menu["w_" + token], undefined);
  }
});
