"use client";
import { modelNames, type Model } from "../lib/models";
import { rateLimitMessage } from "../lib/agent/rate-limit";
import { browserReply, type ReplyStart } from "../lib/browser-reply";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { nanoid } from "nanoid";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { ArrowUp, ArrowUpRight, Link2, Square } from "lucide-react";
import { Shell, remember } from "./shell";
import { ModelPicker } from "./model-picker";
import { Orb } from "./orb";
import type { Turn } from "../lib/schema";

type ChatMessage = UIMessage<{ model: Model }>;
export default function Chat({
  id,
  turns,
  models,
}: {
  id: string;
  turns: Turn[];
  models: Model[];
}) {
  const [model, setModel] = useState<Model | undefined>(
    models.includes(turns.at(-1)?.model ?? "clef-flash")
      ? (turns.at(-1)?.model ?? "clef-flash")
      : models[0],
  );
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const [shared, setShared] = useState(turns.length > 0);
  const [limit, setLimit] = useState(false);
  const [paused, setPaused] = useState<"start" | "resume" | null>(turns.at(-1)?.rateLimited ? "resume" : null);
  const edgeRetry = useRef<ReplyStart | undefined>(undefined);
  const retrying = useRef(false);
  const bottom = useRef<HTMLDivElement>(null);
  const position = useRef(turns.length);
  const title = useRef(turns[0]?.prompt ?? "");
  const initial = useMemo(
    () =>
      turns.flatMap((t): ChatMessage[] => [
        {
          id: "u" + t.position,
          role: "user",
          parts: [{ type: "text", text: t.prompt }],
        },
        {
          id: "a" + t.position,
          role: "assistant",
          metadata: { model: t.model },
          parts: [{ type: "text", text: t.reply }],
        },
      ]),
    [turns],
  );
  const activeRequest = useRef<AbortController | null>(null);
  useEffect(() => {
    const cancel = () => activeRequest.current?.abort();
    window.addEventListener("pagehide", cancel);
    return () => {
      window.removeEventListener("pagehide", cancel);
      cancel();
    };
  }, []);
  const transport = useMemo(
    () =>
      new DefaultChatTransport<ChatMessage>({
        prepareSendMessagesRequest({ messages, body }) {
          if (body?.resume) return { api: "/api/chat/retry", body: { id, position: position.current - 1 } };
          const part = messages.at(-1)?.parts.find((p) => p.type === "text");
          return {
            body: {
              model: body?.model,
              id,
              requestId: nanoid(),
              prompt: part?.text,
              position: position.current,
            },
          };
        },
        async fetch(url, options) {
          const controller = new AbortController();
          activeRequest.current = controller;
          const signal = options?.signal
            ? AbortSignal.any([controller.signal, options.signal])
            : controller.signal;
          const resume = String(url).endsWith("/retry");
          const pause = (edge?: ReplyStart) => {
            edgeRetry.current = edge;
            setPaused("resume");
          };
          if (resume && edgeRetry.current) {
            const start = edgeRetry.current;
            edgeRetry.current = undefined;
            return browserReply(start, signal, pause);
          }
          const response = await fetch(url, { ...options, signal });
          if (response.status === 429) {
            setPaused(resume ? "resume" : "start");
            return new Response(rateLimitMessage, { status: 429 });
          }
          if (response.ok && response.headers.get("X-Conversation-Id") === id) {
            if (!resume) position.current++;
            remember(id, title.current);
            window.history.replaceState(window.history.state, "", "/c/" + id);
            setShared(true);
            return browserReply(await response.json(), signal, pause);
          }
          return response;
        },
      }),
    [id],
  );
  const { messages, sendMessage, regenerate, clearError, stop, status, error } = useChat<ChatMessage>({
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
  async function retry() {
    if (!paused || busy || retrying.current) return;
    retrying.current = true;
    clearError();
    setPaused(null);
    try {
      await regenerate({ body: { model, resume: paused === "resume" } });
    } finally {
      retrying.current = false;
    }
  }
  function submit(message = draft) {
    const text = message.trim();
    if (!text || !model || busy || pending || error || paused === "start") return;
    if (!position.current) title.current = text.slice(0, 72);
    setPaused(null);
    edgeRetry.current = undefined;
    setDraft("");
    setLimit(false);
    void sendMessage({ text }, { body: { model } });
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
                  {m.role === "user"
                    ? "Participant"
                    : m.metadata
                      ? modelNames[m.metadata.model]
                      : "Clef"}
                </strong>
                <div>
                  {m.parts.map((p, i) =>
                    p.type === "text" ? <span key={i}>{p.text}</span> : null,
                  )}
                </div>
                {m.role === "assistant" &&
                  turns[Math.floor(i / 2)]?.status === "interrupted" && !turns[Math.floor(i / 2)]?.rateLimited && (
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
                    <small>Reply limit reached.</small>
                  )}
              </article>
            ))}
            {busy && <small role="status">Thinking…</small>}
            {limit && <small>Reply limit reached.</small>}
            {paused && <div className="reply-retry" role="status">
              <span>{rateLimitMessage}</span>
              <button type="button" disabled={busy} onClick={retry}>Retry</button>
            </div>}
            <div ref={bottom} />
          </section>
        )}
        <section className="compose">
          {error && !paused && (
            <p role="alert">
              {error.message} <a href={shared ? "/c/" + id : "/"}>Reload</a>
            </p>
          )}
          {!messages.length && (
            <div className="prompts" role="group" aria-label="Conversation starters">
              {[
                "Tell me a story about the last train home",
                "How far away is the sun?",
                "Invent a word for the smell of rain",
              ].map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={!model || busy || pending || !!error}
                  onClick={() => submit(p)}
                >
                  <span>{p}</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <textarea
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
              <ModelPicker
                model={model}
                models={models}
                onChange={setModel}
                disabled={busy || pending}
              />
              {!models.length && <a href={shared ? "/c/" + id : "/"}>Retry</a>}
              {busy ? (
                <button
                  type="button"
                  className="send"
                  aria-label="Stop reply"
                  onClick={() => {
                    activeRequest.current?.abort();
                    void stop();
                  }}
                >
                  <Square size={14} />
                </button>
              ) : (
                <button
                  type="submit"
                  className="send"
                  disabled={
                    !model || !draft.trim() || busy || pending || !!error || paused === "start"
                  }
                  aria-label="Send message"
                >
                  <ArrowUp size={18} />
                </button>
              )}
            </footer>
          </form>

        </section>
      </div>
    </Shell>
  );
}
