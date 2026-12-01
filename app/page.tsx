import { nanoid } from "nanoid";
import Chat from "./chat";
export const dynamic = "force-dynamic";
export default function Page() {
  return <Chat id={nanoid()} turns={[]} />;
}
