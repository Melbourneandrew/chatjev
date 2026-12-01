import { Shell } from "../shell";
import { Orb } from "../orb";
export const metadata = { title: "About · Chatjev" };
export default function About() {
  return (
    <Shell about>
      <header>About Chatjev</header>
      <section className="essay">
        <Orb />
        <h1>
          Inside the loop<span>.</span>
        </h1>
        <p className="intro">
          What happens when you ask a decision model to write?
        </p>
        <h2>One character per decision</h2>
        <p>
          Chatjev gives Cloudflare Clef your question, recent turns, and the
          reply so far. Clef picks a printable ASCII character, a newline, or a
          finish signal. Each character appears in the chat and becomes part of
          the next decision. A turn ends after at most 160 characters.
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
