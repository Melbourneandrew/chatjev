import test from "node:test";
import assert from "node:assert/strict";
import { browserReply } from "../lib/browser-reply.ts";
import { isRateLimit } from "../lib/agent/rate-limit.ts";

test("distinguishes quota exhaustion from unrelated inference failures", () => {
  for (const e of [{status:429}, Error("429 Too Many Requests"), Error("quota exceeded")])
    assert.equal(isRateLimit(e), true);
  assert.equal(isRateLimit(Error("Internal server error")), false);
});

for (const persisted of [true,false]) test("429 stops the browser loop, persisted=" + persisted, async t => {
  const start = { requestId:"id", ticket:"token", model:"clef-flash", reply:"Saved words" };
  const methods = [];
  const pauses = [];
  t.mock.method(globalThis,"fetch",async (_,options) => {
    methods.push(options.method);
    return new Response(null,{status:429,headers:persisted ? {"X-ChatJEV-Paused":"true"} : {}});
  });
  const stream = await browserReply(start,new AbortController().signal, (...args) => pauses.push(args)).text();
  assert.match(stream,/Saved words/);
  assert.doesNotMatch(stream,/"type":"error"/);
  assert.deepEqual(methods,["POST"]);
  assert.deepEqual(pauses,[[persisted ? undefined : start]]);
});
