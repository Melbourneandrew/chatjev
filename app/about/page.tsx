import { Shell } from "../shell";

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
        <h2>One character per decision</h2>
        <p>
          ChatJEV gives your selected Clef model your question, recent turns,
          and the reply so far. Clef picks a printable ASCII character, a
          newline, or a finish signal. Each character appears in the chat and
          becomes part of the next decision. A turn ends after at most 160
          characters.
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
