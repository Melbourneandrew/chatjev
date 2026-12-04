import { nanoid } from "nanoid";
import { isConversationId } from "../../../../lib/conversation-id";
import { resumeTurn } from "../../../../lib/store";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!isConversationId(body?.id) || !Number.isSafeInteger(body.position) || body.position < 0)
    return new Response("Invalid retry.", { status: 400 });
  const ticket = nanoid();
  const turn = await resumeTurn(body.id, body.position, ticket);
  if (!turn) return new Response("This conversation changed. Reload to see the latest reply.", { status: 409 });
  return Response.json({ ...turn, ticket }, { headers: { "X-Conversation-Id": body.id } });
}
