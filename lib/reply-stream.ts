import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { compose, maxReplyLength, type Decide } from "./agent/loop";
import { saveReply } from "./store";
import type { Model } from "./models";

export function streamReply({
  id,
  requestId,
  model,
  decide,
  clientSignal,
}: {
  id: string;
  requestId: string;
  model: Model;
  decide: Decide;
  clientSignal: AbortSignal;
}) {
  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      writer.write({
        type: "start",
        messageId: requestId,
        messageMetadata: { model },
      });
      writer.write({ type: "text-start", id: requestId });
      const signal = AbortSignal.any([
        clientSignal,
        AbortSignal.timeout(120000),
      ]);
      let reply = "";
      let status: "interrupted" | "complete" | "limit" = "interrupted";
      try {
        for await (const char of compose(decide, signal)) {
          reply += char;
          if (reply.length % 8 === 0)
            await saveReply(requestId, reply, "writing");
          writer.write({ type: "text-delta", id: requestId, delta: char });
        }
        status = reply.length === maxReplyLength ? "limit" : "complete";
      } finally {
        await saveReply(requestId, reply, status);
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
