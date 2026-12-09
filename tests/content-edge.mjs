import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import dotenv from "dotenv";
dotenv.config({ path: ".env.development", quiet: true });
const origin = process.env.EXPO_PUBLIC_SUPABASE_URL;
assert.equal(
  new URL(origin).hostname,
  "mvkxafzywzuohnbqjqmo.supabase.co",
  "Dev only",
);
const key =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
assert.ok(key);
async function send(name, properties) {
  const response = await fetch(origin + "/functions/v1/product-events", {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({
      v: 1,
      action: "batch",
      token: randomUUID() + randomUUID(),
      batch: [
        {
          id: randomUUID(),
          name,
          properties,
          platform: "web",
          release: "1.0.12",
        },
      ],
    }),
  });
  return response.status;
}
assert.equal(
  await send("content_viewed", {
    article_id: "stop",
    language: "it",
    source: "search_referral",
    campaign: "unknown",
  }),
  403,
  "valid event reaches credential rejection",
);
assert.equal(
  await send("content_cta_clicked", {
    article_id: "review_errors",
    language: "es",
    destination: "signup",
  }),
  403,
);
assert.equal(
  await send("content_viewed", {
    article_id: "stop",
    language: "it",
    source: "search_referral",
    campaign: "unknown",
    url: "https://private.invalid",
  }),
  400,
);
assert.equal(
  await send("content_cta_clicked", {
    article_id: "unknown",
    language: "es",
    destination: "signup",
  }),
  400,
);
console.log(
  "PASS deployed Dev collector: new events recognized; unknown codes and raw extra fields rejected; no data inserted",
);
