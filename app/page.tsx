import { availableModels } from "../lib/model-catalog";
import { nanoid } from "nanoid";
import Chat from "./chat";
export const dynamic = "force-dynamic";
export default async function Page() {
  return <Chat models={await availableModels()} id={nanoid()} turns={[]} />;
}
