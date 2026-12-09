import pages from "@/content/public-pages.json";
import guides from "@/content/guides.json";
import { SITE_BASES } from "@/lib/siteConfig";
export type PublicLanguage = "it" | "es" | "bn";
export const publicPages = pages;
export const editorialGuides = guides;
export const canonicalUrl = (page: { language: string; path: string }) =>
  SITE_BASES[page.language] + page.path;
export function variants(id: string) {
  return pages.filter((page) => page.id === id);
}
