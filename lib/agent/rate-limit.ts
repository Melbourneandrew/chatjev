export const rateLimitMessage = "The model has reached its rate limit. Try again in a little while.";

export function isRateLimit(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const e = error as { status?: unknown; statusCode?: unknown; httpStatus?: unknown; message?: unknown };
  return [e.status, e.statusCode, e.httpStatus].some(status => Number(status) === 429) ||
    (typeof e.message === "string" && /\b429\b|rate[ -]?limit|too many requests|daily (?:neuron |usage )?limit|quota (?:has been )?(?:exhausted|exceeded)/i.test(e.message));
}
