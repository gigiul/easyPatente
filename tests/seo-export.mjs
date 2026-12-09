import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { generate, config, hosts } from "../scripts/seo-export.mjs";
const pages = JSON.parse(fs.readFileSync("content/public-pages.json"));
assert.equal(pages.length, 11);
assert.equal(new Set(pages.map((p) => p.path)).size, 11);
assert.deepEqual(
  JSON.parse(fs.readFileSync("vercel.json")),
  config(),
  "hosting config must match registry",
);
const build = process.argv[2];
if (build) {
  for (const p of pages) {
    const file = path.join(build, p.path + ".html");
    assert.ok(fs.existsSync(file), file);
    const h = fs.readFileSync(file, "utf8");
    assert.equal((h.match(/<h1(?:\s|>)/g) || []).length, 1, p.path + " H1");
    assert.equal(
      (h.match(/rel="canonical"/g) || []).length,
      1,
      p.path + " canonical",
    );
    assert.ok(
      h.includes(`href="${hosts[p.language] + p.path}"`),
      p.path + " absolute canonical",
    );
    assert.ok(h.includes(`lang="${p.language}"`));
    assert.equal(
      (h.match(/name="robots"/g) || []).length,
      1,
      p.path + " robots",
    );
    assert.ok(h.includes('name="twitter:card"'));
    for (const s of h.matchAll(
      /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g,
    ))
      assert.ok(JSON.parse(s[1])["@graph"]);
    const variants = pages.filter((v) => v.id === p.id);
    for (const v of variants)
      assert.ok(h.toLowerCase().includes(`hreflang="${v.language}"`));
  }
  for (const f of ["index.html", "login.html", "productDashboard.html"])
    assert.ok(
      fs.readFileSync(path.join(build, f), "utf8").includes("noindex"),
      "private route " + f,
    );
}
const root = fs.mkdtempSync(path.join(os.tmpdir(), "seo-fixtures-"));
fs.writeFileSync(
  path.join(root, "index.html"),
  "<html><head></head><body></body></html>",
);
for (const p of pages) {
  const f = path.join(root, p.path + ".html");
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(
    f,
    '<html><head><meta name="robots" content="noindex"/></head><body></body></html>',
  );
}
assert.throws(() => generate(root, { production: true }), /approval/);
generate(root, { production: true, editorialApproved: true });
for (const filename of ["robots.txt", "sitemap.xml"])
  assert.ok(!fs.existsSync(path.join(root, filename)), "Production root file must not shadow host rewrite: " + filename);
for (const lang of Object.keys(hosts)) {
  const xml = fs.readFileSync(
    path.join(root, `seo/sitemap-${lang}.xml`),
    "utf8",
  );
  assert.equal((xml.match(/<loc>/g) || []).length, lang === "bn" ? 1 : 5);
  for (const entry of xml.matchAll(/<loc>(.*?)<\/loc>/g))
    assert.equal(new URL(entry[1]).origin, hosts[lang]);
  assert.ok(
    fs
      .readFileSync(path.join(root, `seo/robots-${lang}.txt`), "utf8")
      .includes(`Sitemap: ${hosts[lang]}/sitemap.xml`),
  );
}
assert.ok(
  fs
    .readFileSync(path.join(root, "inizia.html"), "utf8")
    .includes("index,follow"),
);
assert.ok(
  fs
    .readFileSync(path.join(root, "index.html"), "utf8")
    .includes("noindex,follow"),
);
generate(root, { production: false });
assert.ok(fs.existsSync(path.join(root, "robots.txt")), "Preview robots fallback");
assert.ok(fs.existsSync(path.join(root, "sitemap.xml")), "Preview sitemap fallback");
assert.ok(
  !fs
    .readFileSync(path.join(root, "seo/sitemap-it.xml"), "utf8")
    .includes("<loc>"),
);
const routes = config();
// Reusing an output directory must also remove stale preview fallbacks.
generate(root, { production: true, editorialApproved: true });
for (const filename of ["robots.txt", "sitemap.xml"])
  assert.ok(!fs.existsSync(path.join(root, filename)), "Remove stale preview fallback: " + filename);
for (const host of Object.values(hosts)) {
  const hostname = new URL(host).hostname;
  for (const p of pages) {
    const redirects = routes.redirects.filter(
      (r) => r.has[0].value === hostname && r.source === p.path,
    );
    assert.equal(
      redirects.length,
      p.language === Object.keys(hosts).find((k) => hosts[k] === host) ? 0 : 1,
    );
  }
}
console.log(
  "PASS SEO registry, XML, environment isolation, redirects, metadata" +
    (build ? " and 11 exported pages" : ""),
);
