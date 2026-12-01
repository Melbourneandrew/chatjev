import { Shell } from "../shell";

import {
  maxDecisions,
  maxReplyLength,
  turnSeconds,
} from "../../lib/agent/loop";

export const metadata = { title: "About · ChatJEV" };
export default function About() {
  return (
    <Shell about>
      <header>
        <a className="brand" href="/">
          ChatJEV
        </a>
      </header>
      <section className="essay">
        <h1>About ChatJEV</h1>
        <h2>How Clef answers</h2>
        <p>
          Each decision uses your question and recent completed turns. Clef can
          choose a numeric answer, copy a passage, or compose text using words
          and characters. The browser requests one decision at a time and stops
          after a finish signal, {maxReplyLength.toLocaleString("en-US")}{" "}
          characters, {maxDecisions} decisions, or {turnSeconds} seconds.
          Closing the tab stops further decisions.
        </p>
        <h2>A shared conversation</h2>
        <p>
          Anyone with the link can read the thread and add a question. Messages
          live in Cloudflare D1. Your browser keeps a local list of
          conversations you have contributed to, so you can find them again
          without an account.
        </p>
        <a className="aboutlink" href="/">
          Start a conversation →
        </a>
      </section>
    </Shell>
  );
}
