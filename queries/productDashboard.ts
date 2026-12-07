import { supabase } from "@/lib/supabase";
import type { Filters, Snapshot } from "@/components/productDashboard/model";

/** Existing aggregate RPCs retain all server-side admin checks and suppression. */
export async function fetchProductDashboard(
  filters: Filters,
): Promise<Snapshot> {
  const [product, health, billing, tutorial] = await Promise.all([
    supabase.rpc("product_dashboard", {
      days: filters.days,
      client_platform: filters.platform,
      client_release: filters.release,
    }),
    supabase.rpc("product_ops_report", { days: filters.days }),
    supabase.rpc("product_payment_count", { days: filters.days }),
    supabase.rpc("product_tutorial_dropoff", { days: filters.days }),
  ]);
  const results = [product, health, billing, tutorial];
  if (
    results.some(
      (result) =>
        result.error?.message?.toLowerCase().includes("forbidden") ||
        result.error?.code === "42501",
    )
  )
    throw Error("forbidden");
  if (product.error || !product.data) throw Error("unavailable");
  return {
    report: product.data,
    operations: health.error ? null : (health.data ?? []),
    payments: billing.error ? null : billing.data,
    dropoff: tutorial.error ? null : (tutorial.data ?? []),
    receivedAt: new Date().toISOString(),
    partial: [
      health.error && "Diagnostica server",
      billing.error && "Pagamenti contabili",
      tutorial.error && "Abbandono della guida",
    ].filter(Boolean) as string[],
  };
}
