import type { Language } from "@/types/languages";
import type { SiteConfig } from "./siteConfig";

/** Use the same active/site-filtered catalogue as the profile language picker. */
export function onboardingLanguages(
  languages: Language[],
  site: SiteConfig | null,
) {
  return languages
    .filter(
      (language) =>
        language.is_active && (!site || site.languages.includes(language.code)),
    )
    .sort((a, b) => Number(b.code === "it") - Number(a.code === "it"));
}

export function onboardingSecondary(
  primary: string,
  languages: Language[],
  site: SiteConfig | null,
  preference: string | null = null,
): string | null {
  const available = onboardingLanguages(languages, site);
  if (!available.some((language) => language.code === primary))
    throw Error("unavailable_language");
  const others = available.filter((language) => language.code !== primary);
  if (site || others.length === 1) return others[0]?.code ?? null;
  if (primary !== "it" && others.some((language) => language.code === "it"))
    return "it";
  return others.some((language) => language.code === preference)
    ? preference
    : null;
}
