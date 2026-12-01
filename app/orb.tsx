import shapes from "./chat-shapes.json";

export function Orb({ conversationId }: { conversationId: string }) {
  // The random Nano ID picks the artwork once for the lifetime of the chat.
  let seed = 0;
  for (const character of conversationId) {
    seed = (Math.imul(seed, 31) + character.charCodeAt(0)) >>> 0;
  }
  const shape = shapes[seed % shapes.length];
  return (
    <pre aria-hidden="true" className="orb" data-shape={shape.name}>
      {shape.art}
    </pre>
  );
}
