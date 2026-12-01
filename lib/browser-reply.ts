import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import type { Model } from "./models";

// Only the mounted chat drives the loop. Receiving an HTTP response never
// schedules more work on the Worker.
export function browserReply(
  start: { requestId: string; model: Model; ticket: string },
  signal: AbortSignal,
) {
  const { requestId, model } = start;
  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      writer.write({
        type: "start",
        messageId: requestId,
        messageMetadata: { model },
      });
      writer.write({ type: "text-start", id: requestId });
      let ticket = start.ticket;
      let finished = false;
      try {
        while (ticket) {
          signal.throwIfAborted();
          const response = await fetch("/api/chat/step", {
            method: "POST",
            signal,
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ requestId, ticket }),
          });
          if (!response.ok) throw Error(await response.text());
          const step = await response.json();
          if (step.delta)
            writer.write({
              type: "text-delta",
              id: requestId,
              delta: step.delta,
            });
          if (step.status !== "writing") {
            writer.write({ type: "text-end", id: requestId });
            writer.write({
              type: "finish",
              finishReason: step.status === "limit" ? "length" : "stop",
            });
            finished = true;
            break;
          }
          ticket = step.ticket;
        }
      } finally {
        if (!finished)
          void fetch("/api/chat/step", {
            method: "DELETE",
            keepalive: true,
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ requestId }),
          }).catch(() => {});
      }
    },
    onError: () =>
      signal.aborted
        ? "Reply stopped."
        : "Decision interrupted. Reload to see the saved reply.",
  });
  return createUIMessageStreamResponse({ stream });
}
