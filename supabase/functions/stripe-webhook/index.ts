import Stripe from 'npm:stripe@16.12.0';
import { command, env, live, objectId, stripe, syncOrder } from '../_shared/stripe.ts';
import { createAdminClient } from '../_shared/guards.ts';
import { observe } from '../_shared/observe.ts';
Deno.serve(
  observe('webhook', async (req) => {
    if (req.method !== 'POST') return new Response(null, { status: 405 });
    const api = stripe();
    let event: Stripe.Event;
    try {
      event = await api.webhooks.constructEventAsync(
        await req.text(),
        req.headers.get('stripe-signature') ?? '',
        env('STRIPE_WEBHOOK_SECRET'),
        undefined,
        Stripe.createSubtleCryptoProvider(),
      );
    } catch {
      return new Response(null, { status: 400 });
    }
    if (event.livemode !== live() || event.account) return new Response(null, { status: 400 });
    try {
      const obj = event.data.object;
      let customer: string | null = null,
        orderId: string | null = null;
      if (obj.object === 'checkout.session') {
        customer = objectId(obj.customer);
        orderId = obj.metadata?.order ?? null;
      } else if (obj.object === 'subscription') {
        customer = objectId(obj.customer);
        orderId = obj.metadata.order;
      } else if (['invoice', 'charge', 'dispute'].includes(obj.object)) {
        let invoice: string | null = null;
        if (obj.object === 'invoice') {
          invoice = obj.id;
          customer = objectId(obj.customer);
        } else if (obj.object === 'charge' || obj.object === 'dispute') {
          const charge = obj.object === 'charge' ? obj : await api.charges.retrieve(objectId(obj.charge)!);
          customer = objectId(charge.customer);
          invoice = objectId(charge.invoice);
          if (!invoice && charge.payment_intent)
            orderId = (await api.paymentIntents.retrieve(objectId(charge.payment_intent)!)).metadata.order;
        }
        if (invoice) {
          const inv = await api.invoices.retrieve(invoice);
          if (inv.subscription)
            orderId = (await api.subscriptions.retrieve(objectId(inv.subscription)!)).metadata.order;
        }
      }
      if (!customer || !orderId) return new Response(null, { status: 204 });
      const { data: uid, error } = await createAdminClient().rpc('billing_lookup', { cust: customer });
      if (error) throw error;
      if (!uid) return new Response(null, { status: 204 });
      const order = await command('inspect', uid, { order: orderId });
      if (!order.session_id) throw Error('await_checkout');
      await syncOrder(uid, order, event.id);
      return new Response(null, { status: 204 });
    } catch {
      return new Response(null, { status: 503 });
    }
  }),
);
