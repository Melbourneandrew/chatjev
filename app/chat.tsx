"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { nanoid } from "nanoid";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { ArrowUp, ArrowUpRight, Link2, AudioLines } from "lucide-react";
import { Shell, remember } from "./shell";
import { Orb } from "./orb";
import type { Turn } from "../lib/schema";

export default function Chat({ id, turns }: { id: string; turns: Turn[] }) {
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const [shared, setShared] = useState(turns.length > 0);
  const [limit, setLimit] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const position = useRef(turns.length);
  const title = useRef(turns[0]?.prompt ?? "");
  const initial = useMemo(
    () =>
      turns.flatMap((t): UIMessage[] => [
        {
          id: "u" + t.position,
          role: "user",
          parts: [{ type: "text", text: t.prompt }],
        },
        {
          id: "a" + t.position,
          role: "assistant",
          parts: [{ type: "text", text: t.reply }],
        },
      ]),
    [turns],
  );
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        prepareSendMessagesRequest({ messages }) {
          const part = messages.at(-1)?.parts.find((p) => p.type === "text");
          return {
            body: {
              id,
              requestId: nanoid(),
              prompt: part?.text,
              position: position.current,
            },
          };
        },
        async fetch(url, options) {
          const response = await fetch(url, options);
          if (response.ok && response.headers.get("X-Conversation-Id") === id) {
            position.current++;
            remember(id, title.current);
            window.history.replaceState(window.history.state, "", "/c/" + id);
            setShared(true);
          }
          return response;
        },
      }),
    [id],
  );
  const { messages, sendMessage, status, error } = useChat({
    id,
    messages: initial,
    transport,
    onFinish: ({ finishReason }) => setLimit(finishReason === "length"),
  });
  const router = useRouter();
  const pending = turns.at(-1)?.status === "writing";
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(timer);
  }, [pending, router]);
  const busy = status === "submitted" || status === "streaming";
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);
  function submit() {
    const text = draft.trim();
    if (!text || busy || pending || error) return;
    if (!position.current) title.current = text.slice(0, 72);
    setDraft("");
    setLimit(false);
    void sendMessage({ text });
  }
  async function share() {
    try {
      await navigator.clipboard.writeText(location.href);
      setNotice("Link copied");
    } catch {
      setNotice(location.href);
    }
  }
  return (
    <Shell id={id}>
      <header>
        <a className="brand" href="/">
          ChatJEV
        </a>
        {shared && (
          <span className="title">
            {turns[0]?.prompt.slice(0, 60) ||
              (shared ? title.current : "New conversation")}
          </span>
        )}
        {shared && (
          <button onClick={share}>
            <Link2 size={15} /> Share
          </button>
        )}
      </header>
      {notice && (
        <div className="notice" role="status">
          {notice}
        </div>
      )}
      <div className={messages.length ? "workspace active" : "workspace"}>
        {!messages.length ? (
          <section className="welcome">
            <Orb conversationId={id} />
            <h1>What’s on your mind?</h1>
          </section>
        ) : (
          <section className="thread" aria-label="Conversation">
            {messages.map((m, i) => (
              <article key={m.id} className={m.role}>
                <strong>
                  {m.role === "user" ? "Participant" : "Clef Flash"}
                </strong>
                <div>
                  {m.parts.map((p, i) =>
                    p.type === "text" ? <span key={i}>{p.text}</span> : null,
                  )}
                </div>
                {m.role === "assistant" &&
                  turns[Math.floor(i / 2)]?.status === "interrupted" && (
                    <small>Reply interrupted.</small>
                  )}
                {m.role === "assistant" &&
                  turns[Math.floor(i / 2)]?.status === "writing" && (
                    <small>
                      Reply in progress.{" "}
                      <a href={"/c/" + id}>Refresh conversation</a>
                    </small>
                  )}
                {m.role === "assistant" &&
                  turns[Math.floor(i / 2)]?.status === "limit" && (
                    <small>Character limit reached.</small>
                  )}
              </article>
            ))}
            {busy && <small role="status">Choosing a character…</small>}
            {limit && <small>Character limit reached.</small>}
            <div ref={bottom} />
          </section>
        )}
        <section className="compose">
          {error && (
            <p role="alert">
              {error.message} <a href={shared ? "/c/" + id : "/"}>Reload</a>
            </p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <textarea
              ref={box}
              aria-label="Message Clef"
              placeholder="Ask ChatJEV…"
              value={draft}
              maxLength={2000}
              rows={2}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  submit();
                }
              }}
            />
            <footer>
              <span>
                <AudioLines size={14} /> Cloudflare Clef Flash
              </span>
              <button
                type="submit"
                className="send"
                disabled={!draft.trim() || busy || pending || !!error}
                aria-label="Send message"
              >
                <ArrowUp size={18} />
              </button>
            </footer>
          </form>
          {!messages.length && (
            <div className="prompts">
              {[
                "Write a six-word story",
                "What comes after 1, 1, 2, 3, 5?",
                "Draw a cat in ASCII",
              ].map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    setDraft(p);
                    box.current?.focus();
                  }}
                >
                  {p}
                  <ArrowUpRight size={13} />
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </Shell>
  );
}
