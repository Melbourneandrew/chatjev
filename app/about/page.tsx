import { Shell } from "../shell";
import { bagVocabulary } from "../../lib/agent/words";
import { prepareDecision } from "../../lib/agent/clef";
import { maxDecisions, maxReplyLength, turnSeconds } from "../../lib/agent/loop";

export const metadata = { title: "About · ChatJEV" };
export default function About() {
  return <Shell about><header><a className="brand" href="/">ChatJEV</a></header>
    <section className="essay">
    <h1>About ChatJEV</h1>
    <p>What happens when you ask a <a href="https://developers.cloudflare.com/workers-ai/concepts/decision-models/">decision model</a> to tell a story, one choice at a time?</p>
    <blockquote>“I was an empty train, drifts away home without sound”</blockquote>
    <p>Clef Flash wrote that line in an early experiment.</p>
    <p>Picking the next word in a sentence sounds like a modest task for a model that can weigh dozens of possible answers. The surprise is how often Clef loses the thread. Asked how far away the Sun is, it picked the right distance from 90 options. Asked to build the answer one word at a time, it began with “About” and followed it with “the is of.” <a href="/about/next-word">Why is the next word so hard?</a></p>
    <p>Each turn starts with 88 common words, 32 number words, and 100 words drawn at random. To discourage repetition, the menu hides the last twelve words of the draft. Clef can also choose punctuation, start a line or paragraph, or finish.</p>
    <h2>The full prompt</h2>
    <p>Every step sends the latest question, up to eight prior answered turns, and the exact draft. Here is a complete example for the Sun question with an illustrative bag. A real turn gets a random bag, independent of the question.</p>
    <details><summary>See the first word decision</summary><pre>{JSON.stringify(prepareDecision("clef-flash", [], "How far away is the sun?", "", bagVocabulary.slice(0, 100)).input, null, 2)}</pre></details>
    <h2>When does it stop?</h2>
    <p>The default writing instructions favor two paragraphs unless you ask for a different length or form. A finish choice, repetition guard, or turn limit can end a reply earlier. A turn allows up to {maxReplyLength} characters, {maxDecisions} decisions, or {turnSeconds} seconds. Closing the tab stops new decisions. A request already in flight may finish.</p>
    <h2>A shared conversation</h2>
    <p>Anyone with the link can read the conversation and reply. Messages live in Cloudflare D1. Your browser remembers the threads you’ve contributed to. No account is required.</p>
    <p><a href="https://github.com/Melbourneandrew/chatjev">View the source on GitHub</a></p>
    <a className="aboutlink" href="/">Start a conversation →</a></section></Shell>;
}
