import { createAdminClient } from '../_shared/guards.ts';
import { env, syncOrder, type Order } from '../_shared/stripe.ts';
Deno.serve(async (req) => {
  if (
    req.method !== 'POST' ||
    req.headers.get('authorization') !== 'Bearer ' + env('BILLING_RECONCILE_SECRET')
  )
    return new Response(null, { status: 403 });
  const { after = null, scheduled = false } = await req.json();
  const { data, error } = await createAdminClient().rpc('billing_reconcile_page', { after_id: after });
  if (error) return new Response(null, { status: 503 });
  let count = 0;
  try {
    for (const order of data as Order[]) {
      await syncOrder(order.account, order, 'reconcile:' + crypto.randomUUID());
      count++;
    }
  } catch {
    return Response.json({ count }, { status: 503 });
  }
  const next = count === 10 ? data[count - 1].id : null;
  if (scheduled) {
    const { error } = await createAdminClient().rpc('billing_cursor', { finished: !next, next_id: next });
    if (error) return new Response(null, { status: 503 });
  }
  return Response.json({ count, next });
});
