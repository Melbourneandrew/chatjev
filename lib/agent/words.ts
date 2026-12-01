// A small open-class vocabulary gives Clef meaningful continuations to compare.
// Words in the question and the preceding exchange extend it for each turn.
const vocabulary =
  `a an the this that these those I you we they he she it my your our its their
and or but so as if when while until because before after then again still
in on at by to from into over under through between beside beyond across with without of for
is are was were be been has have had do does did can could will would
not no one all each every some few more most only just once first last
there here where how why what who like than too very away back out down up off
small deep bright dark pale soft quiet slow cold warm old new little long thin wide
light sky sea stone earth air wind water river night day morning dusk dawn sun moon stars
hands eyes face feet heart home door room window street road roof glass tree leaf branch grass
shadow edge shore sand snow dust fire cloud sound breath silence time world name voice
falls falling fell holds held takes turns leaves slips drifts lifts breaks bends waits wakes
runs carries moves looks seems becomes whispers sings walks opens closes finds returns
silver gold white black blue red green yellow grey clear empty alone together far near`.split(
    /\s+/,
  );

export const layouts = {
  short: "A short passage or single line",
  couplet: "A two-line poem",
  haiku: "A three-line poem, including haiku",
  stanza: "A stanza of four lines",
  pair: "Two paragraphs",
  several: "Three or more paragraphs",
};
const blocks: Record<string, [number, string]> = {
  couplet: [2, "\n"],
  haiku: [3, "\n"],
  stanza: [4, "\n"],
  pair: [2, "\n\n"],
  several: [3, "\n\n"],
};
export function writingProgress(layout: string, draft: string) {
  const [count, separator] = blocks[layout] ?? [1, "\n\n"];
  const pieces = draft.split(separator);
  const words = pieces.at(-1)?.match(/\S+/g)?.length ?? 0;
  const minimum = layout === "short" ? 1 : separator === "\n" ? 2 : 8;
  return {
    full: words >= (separator === "\n" ? 7 : 40),
    canFinish: pieces.length >= count && words >= minimum,
    separator:
      pieces.length < count && words >= minimum ? separator : undefined,
  };
}

export function wordChoices(prompt: string, previous: string, draft: string) {
  const words = new Set(
    [
      ...(prompt.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? []).slice(
        -40,
      ),
      ...(previous.match(/[\p{L}\p{N}]+/gu) ?? []).slice(-20),
      ...vocabulary,
    ].map((word) => word.toLowerCase()),
  );
  const start = !draft || /[.!?]\s*$/.test(draft);
  const choices: Record<string, string> = {};
  let index = 0;
  for (const word of words) {
    const value =
      start || word === "i" ? word[0].toUpperCase() + word.slice(1) : word;
    choices["w" + index++] = (draft && !/\s$/.test(draft) ? " " : "") + value;
  }
  if (draft && !/[\s.,!?;:]$/.test(draft)) {
    for (const mark of [".", ",", "?", "!", ":"]) choices[mark] = mark;
  }
  return choices;
}
