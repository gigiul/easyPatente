// Exercise the real consent/queue implementation without network or credentials.
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm"),
  ts = require("typescript");
const disk = new Map(),
  calls = [],
  timers = new Map();
let sequence = 0,
  account = null,
  preference = null;
const db = {
  auth: {
    getSession: async () => ({
      data: { session: account ? { user: { id: account } } : null },
    }),
  },
  rpc: async (name) => {
    if (name === "my_product_preference") return { data: preference };
    if (name === "refuse_my_product_metrics") {
      preference = false;
      return { data: null };
    }
    throw Error(name);
  },
  functions: {
    invoke: async (_name, { body }) => {
      calls.push(JSON.parse(JSON.stringify(body)));
      return { data: { token: "visitor-token", allowed: true } };
    },
  },
};
const requireMock = (id) => {
  if (id === "expo-crypto") return { randomUUID: () => `event-${++sequence}` };
  if (id === "expo-constants")
    return {
      expoConfig: {
        version: "1.0.12",
        extra: { productAnalyticsEnabled: true },
      },
    };
  if (id === "react-native") return { Platform: { OS: "web" } };
  if (id === "./supabase") return { supabase: db };
  if (id === "./storage")
    return {
      storage: {
        get: async (k) => disk.get(k),
        set: async (k, v) => disk.set(k, v),
        delete: async (k) => disk.delete(k),
      },
    };
  throw Error(id);
};
const mod = { exports: {} };
vm.runInNewContext(
  `(function(require,module,exports){${ts.transpileModule(fs.readFileSync("lib/productAnalytics.ts", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true } }).outputText}\n})`,
  {
    process: { env: {} },
    URLSearchParams,
    Date,
    setTimeout: (fn) => {
      const id = ++sequence;
      timers.set(id, fn);
      return id;
    },
    clearTimeout: (id) => timers.delete(id),
  },
)(requireMock, mod, mod.exports);
const api = mod.exports,
  view = () =>
    api.track("content_viewed", {
      article_id: "stop",
      language: "it",
      source: "direct_unknown",
      campaign: "unknown",
    });
async function flush() {
  for (const [id, fn] of [...timers]) {
    timers.delete(id);
    await fn();
  }
}
(async () => {
  await api.syncProduct(null);
  view();
  await flush();
  assert.equal(calls.length, 0);
  assert.equal(disk.size, 0, "no identifier before consent");
  await api.chooseProduct(false);
  view();
  await flush();
  assert.equal(calls.length, 0, "refusal sends no analytics");
  assert.ok(![...disk.values()].some((v) => v.includes("token")));
  await api.chooseProduct(true);
  await flush();
  assert.equal(
    calls.filter((c) => c.action === "batch").length,
    0,
    "no retroactive guide view",
  );
  view();
  await flush();
  assert.equal(calls.filter((c) => c.action === "batch").length, 1);
  view();
  await api.chooseProduct(false);
  await flush();
  assert.equal(
    calls.filter((c) => c.action === "batch").length,
    1,
    "revocation drops queued views",
  );
  await api.chooseProduct(true);
  view();
  account = "another-account";
  preference = false;
  await api.syncProduct(account);
  await flush();
  assert.equal(api.canTrack(), false);
  assert.equal(
    calls.filter((c) => c.action === "batch").length,
    1,
    "switching to a refusing account drops prior queue",
  );
  account = null;
  await api.syncProduct(null);
  assert.equal(api.canTrack(), false, "logout resets identity");
  console.log(
    "PASS consent, no retroactive guide history, revocation queue, account conflict and logout",
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
