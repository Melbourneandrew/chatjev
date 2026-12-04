"use client";
import { useEffect, useState } from "react";
import { SquarePen, History, Info } from "lucide-react";
import { isConversationId } from "../lib/conversation-id";
type Entry = { id: string; title: string };
const key = "chatjev.history";
function history(): Entry[] {
  try {
    const items = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(items)
      ? items.filter(
          (e) => typeof e?.title === "string" && isConversationId(e.id),
        )
      : [];
  } catch {
    return [];
  }
}
export function remember(id: string, title: string) {
  try {
    localStorage.setItem(
      key,
      JSON.stringify([{ id, title }, ...history().filter((e) => e.id !== id)]),
    );
    window.dispatchEvent(new Event("chatjev-history"));
  } catch {
    /* Sharing still works when browser storage is unavailable. */
  }
}
export function Shell({
  children,
  id,
  about,
}: {
  children: React.ReactNode;
  id?: string;
  about?: boolean;
}) {
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    const update = () => setEntries(history());
    update();
    window.addEventListener("storage", update);
    window.addEventListener("chatjev-history", update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener("chatjev-history", update);
    };
  }, []);
  return (
    <div className="shell">
      <aside aria-label="Chat navigation">
        <a
          className="rail-action"
          href="/"
          aria-label="New chat"
          title="New chat"
        >
          <SquarePen />
        </a>
        <button
          className="rail-action"
          popoverTarget="history"
          aria-label="Chat history"
          title="Chat history"
        >
          <History />
        </button>
        <div id="history" popover="auto">
          <h2>Recent chats</h2>
          <nav aria-label="Saved chats">
            {entries.map((e) => (
              <a
                key={e.id}
                title={e.title}
                href={"/c/" + e.id}
                aria-current={id === e.id ? "page" : undefined}
              >
                {e.title}
              </a>
            ))}
            {!entries.length && <p>Your chats will appear here.</p>}
          </nav>
        </div>
        <a
          className="rail-action about"
          aria-current={about ? "page" : undefined}
          href="/about"
          title="About ChatJEV"
          aria-label="About ChatJEV"
        >
          <Info />
        </a>
      </aside>
      <main>{children}</main>
    </div>
  );
}
