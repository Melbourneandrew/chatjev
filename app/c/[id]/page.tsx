import { availableModels } from "../../../lib/model-catalog";
import { isConversationId } from "../../../lib/conversation-id";
import { notFound } from "next/navigation";
import { transcript } from "../../../lib/store";
import Chat from "../../chat";
export const dynamic = "force-dynamic";
export default async function Conversation({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isConversationId(id)) notFound();
  const turns = await transcript(id);
  if (!turns.length) notFound();
  return (
    <Chat
      models={await availableModels()}
      key={JSON.stringify([
        id,
        turns.length,
        turns.at(-1)?.status,
        turns.at(-1)?.reply,
      ])}
      id={id}
      turns={turns}
    />
  );
}
