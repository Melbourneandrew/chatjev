import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { bindings, transcript } from "../../../lib/store";
import { compose } from "../../../lib/clef";

import {
  isConversationId,
  nanoIdPattern,
  uuidPattern,
} from "../../../lib/conversation-id";
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (
    !body ||
    !isConversationId(body.id) ||
    (body.position === 0 && !nanoIdPattern.test(body.id)) ||
    typeof body.requestId !== "string" ||
    !uuidPattern.test(body.requestId) ||
    typeof body.prompt !== "string" ||
    !body.prompt.trim() ||
    body.prompt.length > 2000 ||
    !Number.isSafeInteger(body.position) ||
    body.position < 0
  )
    return new Response("Invalid message.", { status: 400 });
  const { id, requestId, position } = body;
  const prompt = body.prompt.trim();
  const env = await bindings();
  const history = await transcript(id);
  if (history.length !== position || history.at(-1)?.status === "writing")
    return new Response("This conversation changed. Reload before sending.", {
      status: 409,
    });
  const inserted = await env.DB.prepare(
    "INSERT OR IGNORE INTO turns(conversation,position,request_id,prompt) VALUES(?,?,?,?)",
  )
    .bind(id, position, requestId, prompt)
    .run();
  if (!inserted.meta.changes)
    return new Response("Message already received. Reload this conversation.", {
      status: 409,
    });
  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      writer.write({ type: "start", messageId: requestId });
      writer.write({ type: "text-start", id: requestId });
      const signal = AbortSignal.any([
        request.signal,
        AbortSignal.timeout(120000),
      ]);
      let reply = "";
      let status = "interrupted";
      try {
        for await (const char of compose(
          env,
          history.slice(-8),
          prompt,
          signal,
        )) {
          reply += char;
          writer.write({ type: "text-delta", id: requestId, delta: char });
        }
        status = reply.length === 160 ? "limit" : "complete";
      } finally {
        await env.DB.prepare(
          "UPDATE turns SET reply=?,status=? WHERE request_id=?",
        )
          .bind(reply, status, requestId)
          .run();
      }
      writer.write({ type: "text-end", id: requestId });
      writer.write({
        type: "finish",
        finishReason: status === "limit" ? "length" : "stop",
      });
    },
    onError: (error) => {
      console.error("Decision loop interrupted", error);
      return "Clef could not finish this reply. Reload to see the saved turn.";
    },
  });
  return createUIMessageStreamResponse({
    stream,
    headers: { "X-Conversation-Id": id },
  });
}
