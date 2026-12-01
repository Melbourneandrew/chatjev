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
  const turns = await transcript(id);
  if (!turns.length) notFound();
  return <Chat key={id} id={id} turns={turns} />;
}
