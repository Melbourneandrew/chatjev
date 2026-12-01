export const modelNames = {
  "clef-flash": "Clef Flash",
  clef: "Clef",
  "clef-omni": "Clef Omni",
} as const;

export type Model = keyof typeof modelNames;

export function isModel(value: unknown): value is Model {
  return typeof value === "string" && Object.hasOwn(modelNames, value);
}
