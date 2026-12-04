import { vocabulary } from "./vocabulary.ts";

const numbers = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million billion".split(" ");
const numberSet = new Set(numbers);
const otherWords = vocabulary.filter(word => !numberSet.has(word));
const core = [...otherWords.slice(0, 88), ...numbers];
export const bagVocabulary = otherWords.slice(88);
export function sampleBag() {
  const pool = bagVocabulary.slice();
  for (let i = 0; i < 100; i++) {
    const j = i + Math.floor(Math.random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 100);
}

export function wordChoices(bag: string[], draft: string) {
  const recent = new Set((draft.toLowerCase().match(/[a-z]+/g) ?? []).slice(-12));
  const choices: Record<string, string> = {};
  for (const word of [...core, ...bag]) {
    if (recent.has(word)) continue;
    const value = !draft || /[.?!]\s*$/.test(draft) || word === "i"
      ? word[0].toUpperCase() + word.slice(1) : word;
    choices["w_" + word] = (draft && !/\s$/.test(draft) ? " " : "") + value;
  }
  if (draft && !/[\s.,!?:]$/.test(draft))
    for (const mark of [".", ",", "?", "!", ":"]) choices[mark] = mark;
  if (draft && !/\s$/.test(draft)) {
    choices.line = "\n";
    choices.paragraph = "\n\n";
  }
  return choices;
}
