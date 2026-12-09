export const guideIds = [
  "stop",
  "study_spanish",
  "rain_distance",
  "review_errors",
] as const;
export type GuideId = (typeof guideIds)[number];
export const contentLanguages = ["it", "es"] as const;
export type ContentLanguage = (typeof contentLanguages)[number];
export type TrafficSource =
  | "campaign"
  | "search_referral"
  | "external_referral"
  | "direct_unknown";
/** Called only after analytics consent. Never returns or stores a raw URL. */
export function classifyEntry(
  href: string,
  referrer: string,
): {
  source: TrafficSource;
  campaign: "school" | "social" | "search" | "other" | "unknown";
} {
  const query = new URL(href).searchParams;
  if (query.has("utm_source")) {
    const raw = query.get("utm_source");
    return {
      source: "campaign",
      campaign:
        raw === "school" || raw === "social" || raw === "search"
          ? raw
          : "other",
    };
  }
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    if (
      /(^|\.)quizpatenteitaliana\.it$/.test(host) ||
      host === new URL(href).hostname
    )
      return { source: "direct_unknown", campaign: "unknown" };
    if (
      /(^|\.)google\.(com|it|es)$/.test(host) ||
      [
        "www.bing.com",
        "bing.com",
        "duckduckgo.com",
        "www.duckduckgo.com",
        "search.yahoo.com",
      ].includes(host)
    )
      return { source: "search_referral", campaign: "unknown" };
    return { source: "external_referral", campaign: "unknown" };
  } catch {
    return { source: "direct_unknown", campaign: "unknown" };
  }
}
