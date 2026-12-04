import { isRateLimit, rateLimitMessage } from "../../../../lib/agent/rate-limit";
import { nanoid } from "nanoid";
import { isConversationId } from "../../../../lib/conversation-id";
import { bindings } from "../../../../lib/cloudflare";
import { claimStep, transcript, updateStep } from "../../../../lib/store";
import { decideStep } from "../../../../lib/agent/clef";
import {
  maxDecisions,
  stepSeconds,
  turnSeconds,
} from "../../../../lib/agent/loop";

export async function DELETE(request: Request) {
  const body = await request.json().catch(() => null);
  if (!isConversationId(body?.requestId))
    return new Response(null, { status: 400 });
  await updateStep(body.requestId, { status: "interrupted", ticket: null });
  return new Response(null, { status: 204 });
}
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!isConversationId(body?.requestId) || !isConversationId(body?.ticket))
    return new Response("Invalid step", { status: 400 });
  const turn = await claimStep(body.requestId, body.ticket);
  if (turn?.status !== "writing")
    return new Response("This step has already ended.", { status: 409 });
  const remaining = (turn.started + turnSeconds) * 1000 - Date.now();
  if (remaining <= 0 || turn.decisions > maxDecisions) {
    await updateStep(turn.requestId, { status: "limit" });
    return Response.json({ delta: "", status: "limit" });
  }
  const signal = AbortSignal.any([
    request.signal,
    AbortSignal.timeout(Math.min(remaining, stepSeconds * 1000)),
  ]);
  let abort!: () => void;
  try {
    const history = await transcript(turn.conversation);
    const env = await bindings();
    signal.throwIfAborted();
    // The local AI binding cannot serialize AbortSignal. At most this single
    // in-flight inference can outlive the HTTP request; it cannot start another.
    const cancelled = new Promise<never>((_, reject) => {
      abort = () => reject(signal.reason);
      signal.addEventListener("abort", abort, { once: true });
      if (signal.aborted) abort();
    });
    if (!turn.bag) throw Error("This turn predates word menus");
    const result = await Promise.race([
      cancelled,
      decideStep(
        env,
        turn.model,
        history.filter((previous) => previous.position < turn.position),
        turn.prompt,
        turn.reply,
        turn.bag,
      ),
    ]);
    signal.throwIfAborted();
    const status =
      result.status === "writing" && turn.decisions === maxDecisions
        ? "limit"
        : result.status;
    const ticket = status === "writing" ? nanoid() : null;
    if (
      !(await updateStep(turn.requestId, {
        ticket,
        reply: turn.reply + result.delta,
        status,
      }))
    )
      return new Response("Turn stopped.", { status: 409 });
    return Response.json({ delta: result.delta, status, ticket });
  } catch (e) {
    if (!signal.aborted && isRateLimit(e)) {
      const saved = await updateStep(turn.requestId, { status: "interrupted", rateLimited: true, ticket: null });
      if (!saved) return new Response("Turn stopped.", { status: 409 });
      return new Response(rateLimitMessage, { status: 429, headers: { "X-ChatJEV-Paused": "true" } });
    }
    await updateStep(turn.requestId, { status: "interrupted", ticket: null });
    console.error("Decision step interrupted", e);
    return new Response("Decision interrupted.", { status: 503 });
  } finally {
    if (abort) signal.removeEventListener("abort", abort);
  }
}
