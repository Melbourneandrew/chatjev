// Shade an ASCII sphere with a travelling sine wave across its surface.
const rows = Array.from({ length: 23 }, (_, row) =>
  Array.from({ length: 51 }, (_, col) => {
    const x = (col - 25) / 24.5,
      y = (row - 11) / 11.3;
    const depth = 1 - x * x - y * y;
    if (depth <= 0) return " ";
    const z = Math.sqrt(depth);
    const wave = Math.sin(12 * y + 3 * x + 4 * z);
    return "·:+x%#@"[Math.round((wave + 1) * 3)];
  }).join(""),
).join("\n");
export function Orb() {
  return (
    <pre aria-hidden="true" className="orb">
      {rows}
    </pre>
  );
}
