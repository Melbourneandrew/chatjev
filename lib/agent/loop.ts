// Each step is a separate browser request. These limits also apply if a client
// keeps requesting steps after the ordinary UI would have stopped.
export const maxDecisions = 48;
export const maxReplyLength = 160;
export const turnSeconds = 45;
export const stepSeconds = 15;

export function isRepeating(text: string) {
  return (
    /(.{1,12})\1{4}$/s.test(text) ||
    (text.length >= 12 && text.slice(-12).replace(/\s/g, "").length < 3)
  );
}
