import dotenv from "dotenv";
import { spawnSync } from "node:child_process";
import { generate } from "./seo-export.mjs";
const production = process.env.VERCEL_ENV === "production";
dotenv.config({
  path: production ? ".env.production" : ".env.development",
  override: false,
});
const expected = production ? "pydwxyxvnkytelbapbsk" : "mvkxafzywzuohnbqjqmo";
if (!process.env.EXPO_PUBLIC_SUPABASE_URL?.includes(expected))
  throw Error("Build environment and Supabase project do not match.");
if (production && process.env.SEO_EDITORIAL_APPROVED !== "true")
  throw Error("Editorial approval required before the production SEO release.");
const result = spawnSync(
  "npx",
  ["expo", "export", "--platform", "web", "--clear"],
  { stdio: "inherit", env: process.env },
);
if (result.status !== 0) process.exit(result.status ?? 1);
generate("dist", {
  production,
  editorialApproved: process.env.SEO_EDITORIAL_APPROVED === "true",
});
