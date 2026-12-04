import {
  authenticated,
  command,
  failedPayment,
  objectId,
  recoverSession,
  stripe,
  type Order,
} from '../_shared/stripe.ts';
Deno.serve(
  authenticated(async (_req, uid) => {
    const orders = await command<Order[]>('deleting', uid);
    if (orders.length) {
      const api = stripe();
      for (const o of orders) {
        if (!o.session_id && o.state !== 'pending') continue;
        // Resolve the same customer/session even if a checkout response was lost.
        let { customer } = await command('buyer', uid);
        if (!customer) {
          const c = await api.customers.create(
            { metadata: { account: uid } },
            { idempotencyKey: 'buyer-' + uid },
          );
          customer = (await command('customer', uid, { customer: c.id })).customer!;
        }
        const s = await recoverSession(api, o, uid, customer);
        if (s.status === 'open') await api.checkout.sessions.expire(s.id);
        if (s.status === 'complete' && s.payment_status === 'unpaid' && !s.subscription) {
          const intentId = objectId(s.payment_intent);
          if (!intentId || !failedPayment((await api.paymentIntents.retrieve(intentId)).status))
            throw Error('pending');
        }
        if (typeof s.subscription === 'string') {
          const sub = await api.subscriptions.retrieve(s.subscription);
          if (!['canceled', 'incomplete_expired'].includes(sub.status))
            await api.subscriptions.cancel(sub.id);
        }
      }
    }
    await command('deletion_ready', uid);
    return { ready: true };
  }),
);
