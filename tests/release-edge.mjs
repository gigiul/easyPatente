import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import dotenv from "dotenv";

const environment = process.argv[2];
assert.ok(["dev", "prod"].includes(environment), "Specify dev or prod explicitly");
dotenv.config({ path: environment === "prod" ? ".env.production" : ".env.development", quiet: true });
const origin = process.env.EXPO_PUBLIC_SUPABASE_URL;
assert.equal(new URL(origin).hostname, (environment === "prod" ? "pydwxyxvnkytelbapbsk" : "mvkxafzywzuohnbqjqmo") + ".supabase.co");
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
assert.ok(key);
async function post(slug, body) {
  return fetch(origin + "/functions/v1/" + slug, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
const event = {
  id: randomUUID(), name: "content_viewed", platform: "web", release: "1.0.12",
  properties: { article_id: "stop", language: "it", source: "search_referral", campaign: "unknown" },
};
const invalidToken = randomUUID() + randomUUID();
assert.equal((await post("product-events", { v: 1, action: "batch", token: invalidToken, batch: [event] })).status, 403);
assert.equal((await post("product-events", { v: 1, action: "batch", token: invalidToken,
  batch: [{ ...event, properties: { ...event.properties, url: "https://synthetic.invalid" } }] })).status, 400);

// An anonymous synthetic visitor only: no account, quiz, explanation or progress writes.
// Always revoke its consent and erase its history, including on assertion failure.
let token;
try {
  const accepted = await post("product-events", { v: 1, action: "accept" });
  assert.equal(accepted.status, 200);
  const data = await accepted.json();
  token = data.token;
  assert.match(token, /^[a-f0-9-]{72}$/);
  assert.equal(data.allowed, true);
  const body = { v: 1, action: "batch", token, batch: [event] };
  assert.equal((await post("product-events", body)).status, 200);
  assert.equal((await post("product-events", body)).status, 200, "retry stays idempotent");
} finally {
  if (token) {
    const revoked = await post("product-events", { v: 1, action: "revoke", token });
    assert.equal(revoked.status, 200, "synthetic visitor and events must be erased");
  }
}
assert.equal((await post("product-events", { v: 1, action: "batch", token, batch: [event] })).status, 403);
assert.equal((await post("chat", { message: "Controllo sintetico del rilascio", history: [] })).status, 401, "valid chat input still requires authenticated identity");
assert.equal((await post("live", {})).status, 401, "voice ticket requires authenticated identity");
assert.equal((await post("explain-question", {})).status, 400, "explanations require a question ID; do not generate test explanations");
console.log(`PASS ${environment}: guide ingestion/retry/revocation, chat/voice authentication and explanation input validation; synthetic visitor erased; no quiz/progress/AI generation`);
