import { availableModels } from "../../../lib/model-catalog";
import { isModel } from "../../../lib/models";
import { bindings } from "../../../lib/cloudflare";
import { streamReply } from "../../../lib/reply-stream";
import { transcript, insertTurn } from "../../../lib/store";
import { clefDecision } from "../../../lib/agent/clef";

import { isConversationId } from "../../../lib/conversation-id";
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (
    !body ||
    !isModel(body.model) ||
    !isConversationId(body.id) ||
    !isConversationId(body.requestId) ||
    typeof body.prompt !== "string" ||
    !body.prompt.trim() ||
    body.prompt.length > 2000 ||
    !Number.isSafeInteger(body.position) ||
    body.position < 0
  )
    return new Response("Invalid message.", { status: 400 });
  const { id, requestId, position } = body;
  const model = body.model;
  if (!(await availableModels()).includes(model))
    return new Response(
      "Model unavailable. Reload to choose an available model.",
      { status: 503 },
    );
  const prompt = body.prompt.trim();
  const env = await bindings();
  const history = await transcript(id);
  if (history.length !== position || history.at(-1)?.status === "writing")
    return new Response("This conversation changed. Reload before sending.", {
      status: 409,
    });
  if (
    !(await insertTurn({
      conversation: id,
      position,
      requestId,
      prompt,
      model,
    }))
  )
    return new Response("Message already received. Reload this conversation.", {
      status: 409,
    });
  return streamReply({
    id,
    requestId,
    model,
    clientSignal: request.signal,
    decide: clefDecision(env, model, history.slice(-8), prompt),
  });
}
