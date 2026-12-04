import { isRateLimit } from "./agent/rate-limit";
import { bindings } from "./cloudflare";
import { modelNames, type Model } from "./models";

let cache: { options: Model[]; expires: number } | undefined;

export async function availableModels(reportRateLimit = false): Promise<Model[]> {
  if (cache && Date.now() < cache.expires) return cache.options;
  const { AI } = await bindings();
  try {
    const entries = await AI.models({ search: "clef", per_page: 100 });
    const active = new Set(
      entries
        .filter(
          (entry) =>
            !entry.properties?.some(
              (p) => p.property_id === "deprecationDate" && p.value,
            ),
        )
        .map((entry) => entry.name),
    );
    const options = (Object.keys(modelNames) as Model[]).filter((model) =>
      active.has("@cf/cloudflare/" + model),
    );
    cache = { options, expires: Date.now() + 300_000 };
    return options;
  } catch (error) {
    if (reportRateLimit && isRateLimit(error)) throw error;
    console.error("Could not load Clef catalog", error);
    return [];
  }
}
