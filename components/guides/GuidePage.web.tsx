import Head from "expo-router/head";
import { Link, type Href } from "expo-router";
import Constants from "expo-constants";
import { SeoHead } from "@/components/SeoHead";
import { editorialGuides, canonicalUrl } from "@/lib/seo/pages";
import { useGuideMetrics } from "./useGuideMetrics";
import type { GuideId, ContentLanguage } from "@/lib/contentAttribution";
const labels = {
  it: {
    home: "Torna a quizPatente",
    guides: "Guide per prepararti",
    intro: "PATENTE ITALIANA · GUIDA ALLO STUDIO",
    review:
      "Bozza per revisione editoriale · non ancora approvata per la pubblicazione",
    summary: "Da ricordare",
    try: "Prova il quiz e il professore AI",
    signup: "Inizia a esercitarti",
    sources: "Fonti e riferimenti",
    related: "Continua a prepararti",
    updated: "Contenuto preparato il",
    editor:
      "Contenuto di quizPatente · fonti indicate sotto. Revisione editoriale umana richiesta prima della pubblicazione.",
    cta: "Porta questa regola nei tuoi quiz.",
    privacy: "Privacy",
    terms: "Termini",
  },
  es: {
    home: "Volver a quizPatente",
    guides: "Guías de preparación",
    intro: "PERMISO ITALIANO · GUÍA DE ESTUDIO",
    review:
      "Borrador para revisión editorial y de un hablante nativo · publicación pendiente",
    summary: "Para recordar",
    try: "Prueba el test y el profesor IA",
    signup: "Empieza a practicar",
    sources: "Fuentes y referencias",
    related: "Sigue preparándote",
    updated: "Contenido preparado el",
    editor:
      "Contenido de quizPatente · fuentes indicadas a continuación. Requiere revisión editorial humana y de un hablante nativo antes de publicarse.",
    cta: "Lleva esta regla a tus test.",
    privacy: "Privacidad",
    terms: "Condiciones",
  },
};
export default function GuidePage({
  slug,
  language,
}: {
  slug: string;
  language: ContentLanguage;
}) {
  const guide = editorialGuides.find(
    (g) => g.language === language && g.path.split("/").pop() === slug,
  );
  if (!guide) return <main>Guida non disponibile.</main>;
  return <Article guide={guide} language={language} />;
}
function Article({
  guide,
  language,
}: {
  guide: (typeof editorialGuides)[number];
  language: ContentLanguage;
}) {
  const t = labels[language],
    record = useGuideMetrics(guide.id as GuideId, language),
    landing = language === "it" ? "/inizia" : "/empieza";
  const others = editorialGuides.filter(
    (g) => g.language === language && g.id !== guide.id,
  );
  const alternate = editorialGuides.find(
    (g) => g.language !== language && g.id === guide.id,
  )!;
  return (
    <main className="ep epGuide" lang={language}>
      <SeoHead
        id={guide.id}
        language={language}
        path={guide.path}
        title={guide.title + " | quizPatente"}
        description={guide.description}
        modified={guide.modified}
        article
      />
      <Head>
        <link rel="stylesheet" href="/landing/site.css" />
      </Head>
      <header className="epNav">
        <Link
          className="epBrand"
          href={landing as Href}
          onPress={() => record("landing")}
        >
          <img src="/landing/brand.webp" width="38" height="38" alt="" />
          <span>
            quiz<b>Patente</b>
          </span>
        </Link>
        <nav>
          <Link
            href={
              (Constants.expoConfig?.extra?.seoIndexable
                ? canonicalUrl(alternate)
                : alternate.path) as Href
            }
          >
            {alternate.language === "it" ? "Italiano" : "Español"}
          </Link>
          <Link href="/login">{language === "it" ? "Accedi" : "Entrar"}</Link>
        </nav>
      </header>
      <article className="epArticle">
        <Link
          className="epGuideBack"
          href={landing as Href}
          onPress={() => record("landing")}
        >
          ← {t.home}
        </Link>
        <p className="epLabel">{t.intro}</p>
        <h1>{guide.title}</h1>
        <p className="epGuideLead">{guide.intro}</p>
        {!Constants.expoConfig?.extra?.editorialApproved && (
          <p className="epGuideReview">{t.review}</p>
        )}
        <p className="epGuideMeta">
          {t.updated} <time dateTime={guide.modified}>08/12/2026</time>
        </p>
        <div className="epGuideSummary">
          <h2>{t.summary}</h2>
          <ul>
            {guide.summary.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        {guide.sections.map((section, index) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            {section.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
            {index === 0 && (
              <Link
                className="epGuideInlineCta"
                href={landing as Href}
                onPress={() => record("landing")}
              >
                {t.try} →
              </Link>
            )}
          </section>
        ))}
        <section className="epGuideSources">
          <h2>{t.sources}</h2>
          <ul>
            {guide.sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noopener noreferrer">
                  {source.title} ↗
                </a>
              </li>
            ))}
          </ul>
          <p>
            {Constants.expoConfig?.extra?.editorialApproved
              ? language === "it"
                ? "Responsabilità editoriale: quizPatente. Fonti e revisione del contenuto approvate per la pubblicazione."
                : "Responsabilidad editorial: quizPatente. Fuentes y revisión del contenido aprobadas para publicación."
              : t.editor}
          </p>
        </section>
        <div className="epGuideCta">
          <h2>{t.cta}</h2>
          <Link
            className="epPrimary"
            href="/signup"
            onPress={() => record("signup")}
          >
            {t.signup} →
          </Link>
        </div>
      </article>
      <section className="epGuideRelated">
        <h2>{t.related}</h2>
        <div>
          {others.map((g) => (
            <Link key={g.id} href={g.path as Href}>
              {g.title} →
            </Link>
          ))}
        </div>
      </section>
      <footer>
        <span className="epBrand">
          quiz<b>Patente</b>
        </span>
        <div>
          <Link href="/privacy">{t.privacy}</Link>
          <Link href="/terms">{t.terms}</Link>
        </div>
      </footer>
    </main>
  );
}
