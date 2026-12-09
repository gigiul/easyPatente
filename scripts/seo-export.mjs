import fs from "node:fs";
import path from "node:path";
const pages = JSON.parse(
  fs.readFileSync(new URL("../content/public-pages.json", import.meta.url)),
);
export const hosts = {
  it: "https://www.quizpatenteitaliana.it",
  es: "https://es.quizpatenteitaliana.it",
  bn: "https://bn.quizpatenteitaliana.it",
};
const escaped = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
export function config() {
  const redirects = [],
    rewrites = [];
  for (const [language, origin] of Object.entries(hosts)) {
    const host = new URL(origin).hostname;
    rewrites.push(
      {
        source: "/sitemap.xml",
        has: [{ type: "host", value: host }],
        destination: `/seo/sitemap-${language}.xml`,
      },
      {
        source: "/robots.txt",
        has: [{ type: "host", value: host }],
        destination: `/seo/robots-${language}.txt`,
      },
    );
    for (const p of pages.filter((p) => p.language !== language))
      redirects.push({
        source: p.path,
        has: [{ type: "host", value: host }],
        destination: hosts[p.language] + p.path,
        permanent: true,
      });
  }
  return {
    cleanUrls: true,
    buildCommand: "node scripts/vercel-build.mjs",
    outputDirectory: "dist",
    redirects,
    rewrites,
    headers: [
      {
        source: "/(.*)",
        missing: [
          { type: "host", value: "(www|es|bn)\\.quizpatenteitaliana\\.it" },
        ],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ],
  };
}
export function generate(
  dir,
  { production = false, editorialApproved = false } = {},
) {
  if (production && !editorialApproved)
    throw Error(
      "Production SEO release requires SEO_EDITORIAL_APPROVED=true after the owner's publication approval.",
    );
  fs.mkdirSync(path.join(dir, "seo"), { recursive: true });
  const indexable = production ? pages : [];
  for (const [lang, host] of Object.entries(hosts)) {
    const entries = indexable.filter((p) => p.language === lang);
    fs.writeFileSync(
      path.join(dir, `seo/sitemap-${lang}.xml`),
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        entries
          .map(
            (p) =>
              `<url><loc>${escaped(host + p.path)}</loc><lastmod>${p.modified}</lastmod></url>`,
          )
          .join("") +
        "</urlset>\n",
    );
    fs.writeFileSync(
      path.join(dir, `seo/robots-${lang}.txt`),
      `User-agent: *\nAllow: /\n${production ? `Sitemap: ${host}/sitemap.xml` : "# Non-production: noindex in HTML and response headers; no public sitemap advertised."}\n`,
    );
  }
  // Vercel serves existing files before its rewrites. A root fallback in the
  // production artifact would shadow all three host-specific SEO responses.
  for (const file of ["robots.txt", "sitemap.xml"])
    fs.rmSync(path.join(dir, file), { force: true });
  if (!production) {
    fs.writeFileSync(
      path.join(dir, "robots.txt"),
      "User-agent: *\nAllow: /\n# Indexing is controlled by noindex on non-production HTML and headers.\n",
    );
    fs.writeFileSync(
      path.join(dir, "sitemap.xml"),
      '<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>',
    );
  }
  const walk = (d) =>
    fs
      .readdirSync(d, { withFileTypes: true })
      .flatMap((e) =>
        e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)],
      );
  for (const file of walk(dir).filter((f) => f.endsWith(".html"))) {
    const rel = path
      .relative(dir, file)
      .replaceAll(path.sep, "/")
      .replace(/\.html$/, "")
      .replace(/\/index$/, "");
    const publicPage = pages.find((p) => p.path === "/" + rel);
    const robots = production && publicPage ? "index,follow" : "noindex,follow";
    let html = fs
      .readFileSync(file, "utf8")
      .replace(/<meta\b(?=[^>]*\bname=["']robots["'])[^>]*>/gi, "");
    html = html.replace(
      "</head>",
      `<meta data-rh="true" name="robots" content="${robots}"/></head>`,
    );
    fs.writeFileSync(file, html);
  }
  return {
    publicPages: pages.length,
    indexable: production ? pages.length : 0,
  };
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  if (process.argv.includes("--config"))
    fs.writeFileSync("vercel.json", JSON.stringify(config(), null, 2) + "\n");
  else {
    const dir = process.argv[2] ?? "dist";
    console.log(
      generate(dir, {
        production: process.env.VERCEL_ENV === "production",
        editorialApproved: process.env.SEO_EDITORIAL_APPROVED === "true",
      }),
    );
  }
}
