import { Shell } from "../../shell";

export const metadata = { title: "Why is the next word so hard? · ChatJEV" };

export default function NextWord() {
  return <Shell about>
    <header><a className="brand" href="/">ChatJEV</a></header>
    <section className="essay">
      <h1>Why is the next word so hard?</h1>
      <p>We asked Clef Flash how far away the Sun is. In one experiment it chose kilometers, then picked a distance from 90 possibilities. <a href="/c/VoSCIvZ7sm8TI1yvxtxXv">It picked 150 million km.</a> The entire distance was available as one choice.</p>
      <p>We asked again with a menu of individual words. Clef could see the question and everything it had written so far. <a href="/c/fr11f7tAbiZad74aQrIIC">Here’s where it stopped.</a></p>
      <blockquote>“About the is of million year time what”</blockquote>
      <p>“About” is a promising start. What should come after it? In that run, “fifty” was missing from the vocabulary altogether. Even with the right words on the menu, choosing “one” only helps if later choices carry the thought through “hundred,” “fifty,” and “million.” Each decision commits the next one to a slightly different sentence.</p>
      <p>That’s what makes this experiment interesting. A model can recognize a good answer when it sees the whole thing. How much of that ability survives when it can only see a few words ahead? Here it sees just one candidate word ahead, and our menu and repetition rule narrow its options further. These two runs leave open how much each constraint matters.</p>
      <a className="aboutlink" href="/about">Back to About</a>
    </section>
  </Shell>;
}
