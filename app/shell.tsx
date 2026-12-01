"use client";
import { useEffect, useState } from "react";
import { AudioLines, Plus, MessageSquare, Info, Menu, X } from "lucide-react";
type Entry = { id: string; title: string };
const key = "chatjev.conversations";
function history(): Entry[] {
  try {
    const items = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(items)
      ? items.filter(
          (e) => typeof e?.title === "string" && /^[\da-f-]{36}$/i.test(e.id),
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
  const [open, setOpen] = useState(false);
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
      <button
        className="mobile-menu"
        aria-label={open ? "Close history" : "Open history"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      {open && (
        <button
          className="backdrop"
          aria-label="Close history"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={open ? "open" : ""}>
        <a className="brand" href="/">
          <b>
            <AudioLines size={22} />
          </b>
          Chatjev
        </a>
        <a className="new" href="/">
          <Plus size={16} /> New conversation
        </a>
        <div className="eyebrow">Your conversations</div>
        <nav>
          {entries.map((e) => (
            <a
              key={e.id}
              className={id === e.id ? "selected" : ""}
              href={"/c/" + e.id}
            >
              <MessageSquare size={15} />
              <span>{e.title}</span>
            </a>
          ))}
          {!entries.length && (
            <p className="muted">Chats you join appear here.</p>
          )}
        </nav>
        <a className={"aboutlink " + (about ? "selected" : "")} href="/about">
          <Info size={16} /> About Chatjev
        </a>
      </aside>
      <main>{children}</main>
    </div>
  );
}
