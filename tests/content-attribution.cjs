const fs = require("node:fs"),
  vm = require("node:vm"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const mod = { exports: {} };
vm.runInNewContext(
  `(function(exports){${ts.transpileModule(fs.readFileSync("lib/contentAttribution.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText}\n})`,
  { URL },
)(mod.exports);
const classify = mod.exports.classifyEntry;
assert.equal(
  classify(
    "https://www.quizpatenteitaliana.it/guide/stop?utm_source=school",
    "https://google.it?q=email",
  ).source,
  "campaign",
);
assert.equal(
  classify(
    "https://www.quizpatenteitaliana.it/guide/stop",
    "https://www.google.es/search?q=secret",
  ).source,
  "search_referral",
);
assert.equal(
  classify(
    "https://www.quizpatenteitaliana.it/guide/stop",
    "https://www.google.es.evil.test",
  ).source,
  "external_referral",
);
assert.equal(
  classify(
    "https://www.quizpatenteitaliana.it/inizia",
    "https://es.quizpatenteitaliana.it/guias/a",
  ).source,
  "direct_unknown",
);
assert.equal(
  classify("https://www.quizpatenteitaliana.it/inizia", "").source,
  "direct_unknown",
);
assert.equal(
  classify(
    "https://www.quizpatenteitaliana.it/inizia?utm_source=sentinel@email.test",
    "",
  ).campaign,
  "other",
);
for (const r of [
  "",
  "https://google.it/search?q=sentinel",
  "https://evil.test/sentinel",
])
  assert.ok(
    !JSON.stringify(
      classify("https://www.quizpatenteitaliana.it/inizia", r),
    ).includes("sentinel"),
  );
console.log(
  "PASS source classification without raw URLs, terms or identifiers",
);
