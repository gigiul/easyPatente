import {
  authenticated,
  command,
  origins,
  recoverSession,
  returnBase,
  stripe,
  syncOrder,
} from '../_shared/stripe.ts';
import { observe } from '../_shared/observe.ts';
Deno.serve(
  observe(
    'checkout',
    authenticated(async (req, uid) => {
      const { plan, origin, native } = await req.json();
      if (!['monthly', 'six_month_pass'].includes(plan) || !origins.includes(origin)) throw Error('invalid');
      const api = stripe();
      for (let attempt = 0; attempt < 2; attempt++) {
        const order = await command('open', uid, {
          plan,
          origin,
          site: returnBase(req),
          native: native === true,
        });
        let customer = order.customer;
        if (!customer) {
          const c = await api.customers.create(
            { metadata: { account: uid } },
            { idempotencyKey: 'buyer-' + uid },
          );
          customer = (await command('customer', uid, { customer: c.id })).customer!;
        }
        const session = await recoverSession(api, order, uid, customer);
        await command('session', uid, { order: order.id, session: session.id });
        if (session.status === 'complete') {
          const result = await syncOrder(
            uid,
            { ...order, session_id: session.id, customer },
            'return:' + session.id,
          );
          if (result === 'expired') continue;
          throw Error('pending');
        }
        if (session.status === 'expired' || order.plan !== plan) {
          if (session.status === 'open') await api.checkout.sessions.expire(session.id);
          await command('expire', uid, { order: order.id });
          continue;
        }
        if (!session.url) throw Error('pending');
        return { url: session.url };
      }
      throw Error('pending');
    }),
  ),
);
