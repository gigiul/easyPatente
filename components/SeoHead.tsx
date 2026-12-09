import Head from "expo-router/head";
import Constants from "expo-constants";
import { canonicalUrl, variants } from "@/lib/seo/pages";
export function SeoHead({
  id,
  language,
  path,
  title,
  description,
  modified,
  article = false,
}: {
  id: string;
  language: string;
  path: string;
  title: string;
  description: string;
  modified: string;
  article?: boolean;
}) {
  const page = { language, path },
    url = canonicalUrl(page),
    alternates = variants(id);
  const defaultPage =
    alternates.find((p) => p.language === "it") ?? alternates[0];
  const origin = new URL(url).origin;
  const graph: object[] = [
    {
      "@type": "WebSite",
      "@id": origin + "/#website",
      name: "quizPatente",
      url:
        origin +
        (language === "it"
          ? "/inizia"
          : language === "es"
            ? "/empieza"
            : "/bn/start"),
      inLanguage: language,
    },
    {
      "@type": article ? "Article" : "WebPage",
      "@id": url + "#page",
      url,
      name: title,
      headline: title,
      description,
      inLanguage: language,
      dateModified: modified,
      isPartOf: { "@id": origin + "/#website" },
      ...(article
        ? { publisher: { "@type": "Organization", name: "quizPatente" } }
        : {}),
    },
  ];
  if (article)
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "quizPatente",
          item: origin + (language === "it" ? "/inizia" : "/empieza"),
        },
        { "@type": "ListItem", position: 2, name: title, item: url },
      ],
    });
  const schema = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": graph,
  }).replace(/</g, "\\u003c");
  return (
    <Head>
      <html lang={language} />
      <link
        rel="preload"
        href="/landing/dm-sans.woff2"
        as="font"
        type="font/woff2"
        crossOrigin="anonymous"
      />
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta
        name="robots"
        content={
          Constants.expoConfig?.extra?.seoIndexable
            ? "index,follow"
            : "noindex,follow"
        }
      />
      <link rel="canonical" href={url} />
      {alternates.map((p) => (
        <link
          key={p.language}
          rel="alternate"
          hrefLang={p.language}
          href={canonicalUrl(p)}
        />
      ))}
      <link
        rel="alternate"
        hrefLang="x-default"
        href={canonicalUrl(defaultPage)}
      />
      <meta property="og:type" content={article ? "article" : "website"} />
      <meta property="og:site_name" content="quizPatente" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta
        property="og:image"
        content={origin + "/landing/quiz-preview.jpg"}
      />
      <meta
        property="og:image:alt"
        content="quizPatente · Quiz della patente italiana"
      />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta
        name="twitter:image"
        content={origin + "/landing/quiz-preview.jpg"}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: schema }}
      />
    </Head>
  );
}
