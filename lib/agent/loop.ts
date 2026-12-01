// Each step is a separate browser request. These limits also apply if a client
// keeps requesting steps after the ordinary UI would have stopped.
export const maxDecisions = 160;
export const maxReplyLength = 1000;
export const turnSeconds = 120;
export const stepSeconds = 15;

export function isRepeating(text: string) {
  return (
    /(?:\b([\w'-]+(?: [\w'-]+){0,3}))(?:\s+\1){3}\s*$/i.test(text) ||
    /(.{1,12})\1{4}$/s.test(text) ||
    (text.length >= 12 && text.slice(-12).replace(/\s/g, "").length < 3)
  );
}
