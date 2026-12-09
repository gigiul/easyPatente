import { useEffect, useRef, useSyncExternalStore } from "react";
import { canTrack, subscribeChoice, track } from "@/lib/productAnalytics";
import {
  classifyEntry,
  type GuideId,
  type ContentLanguage,
} from "@/lib/contentAttribution";
export function useGuideMetrics(article: GuideId, language: ContentLanguage) {
  const consent = useSyncExternalStore(subscribeChoice, canTrack, () => false);
  const seen = useRef<string | null>(null),
    key = article + "/" + language;
  useEffect(() => {
    if (!consent) {
      seen.current = null;
      return;
    }
    if (seen.current === key) return;
    const entry = classifyEntry(window.location.href, document.referrer);
    track("content_viewed", { article_id: article, language, ...entry });
    seen.current = key;
  }, [consent, article, language, key]);
  return (destination: "landing" | "signup") =>
    track("content_cta_clicked", {
      article_id: article,
      language,
      destination,
    });
}
