export const nanoIdPattern = /^[A-Za-z0-9_-]{21}$/;
export const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isConversationId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    (nanoIdPattern.test(value) || uuidPattern.test(value))
  );
}
