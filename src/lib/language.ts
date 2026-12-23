export function resolveLanguage(query: string | null, saved: string | undefined, accepted: string | null) {
  if (query === "zh" || query === "en") return query;
  if (saved === "zh" || saved === "en") return saved;
  return /^zh(?:[-,;]|$)/i.test(accepted ?? "") ? "zh" : "en";
}
