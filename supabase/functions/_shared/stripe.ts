import Stripe from 'npm:stripe@16.12.0';
import { createAdminClient } from './guards.ts';
import { corsHeaders, json } from './cors.ts';
export function env(name: string) {
  const value = Deno.env.get(name);
  if (!value) throw Error('configuration');
  return value;
}
export const stripe = () =>
  new Stripe(env('STRIPE_SECRET_KEY'), {
    apiVersion: '2024-06-20',
    httpClient: Stripe.createFetchHttpClient(),
  });
export const price = (plan: string) => env(plan === 'monthly' ? 'STRIPE_PRICE_MONTHLY' : 'STRIPE_PRICE_PASS');
export const live = () => env('STRIPE_SECRET_KEY').startsWith('sk_live_');
export const origins = ['home_category', 'study_category', 'profile', 'chat'];
export function returnBase(req: Request) {
  const sites = env('BILLING_SITE_ORIGINS')
    .split(',')
    .map((s) => new URL(s.trim()).origin);
  const origin = req.headers.get('origin');
  return origin && sites.includes(origin) ? origin : sites[0];
}
export type Order = {
  site: string;
  native_return: boolean;
  generation: number;
  id: string;
  account: string;
  customer: string | null;
  session_id: string | null;
  subscription_id: string | null;
  state: string;
  plan: string;
  origin: string;
  created_at: string;
};
export async function command<T = Order>(
  cmd: string,
  uid: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  const { data, error } = await createAdminClient().rpc('billing_command', { cmd, uid, args });
  if (error) throw Error(error.message);
  return data as T;
}
export function authenticated(handle: (req: Request, uid: string) => Promise<Record<string, unknown>>) {
  return async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
    if (req.method !== 'POST') return json({}, 405);
    try {
      const jwt = req.headers.get('authorization')?.replace(/^Bearer /i, '');
      if (!jwt) return json({}, 401);
      const { data, error } = await createAdminClient().auth.getUser(jwt);
      if (error || !data.user) return json({}, 401);
      return json(await handle(req, data.user.id));
    } catch (e) {
      const code = e instanceof Error ? e.message : 'failed';
      if (['invalid', 'unavailable', 'pending', 'deleting'].includes(code)) return json({ code }, 409);
      return json({ code: 'billing_unavailable' }, 503);
    }
  };
}
export const objectId = (o: string | { id: string } | null | undefined) =>
  typeof o === 'string' ? o : (o?.id ?? null);
export async function chargeState(api: Stripe, charge: Stripe.Charge) {
  let blocked = charge.refunded;
  if (charge.disputed) {
    const disputes = await api.disputes.list({ charge: charge.id, limit: 10 });
    blocked ||= disputes.data.some((d) => !['won', 'warning_closed'].includes(d.status));
  }
  return { charge: charge.id, blocked, partial: !charge.refunded && charge.amount_refunded > 0 };
}
export function failedPayment(status?: Stripe.PaymentIntent.Status) {
  return status === 'canceled' || status === 'requires_payment_method';
}
export async function syncOrder(uid: string, order: Order, event: string) {
  const api = stripe();
  order = await command('sync_start', uid, { order: order.id });
  if (!order.session_id) return;
  const session = await api.checkout.sessions.retrieve(order.session_id, {
    expand: ['line_items', 'payment_intent.latest_charge', 'subscription'],
  });
  if (
    session.livemode !== live() ||
    session.customer !== order.customer ||
    session.metadata?.order !== order.id ||
    session.client_reference_id !== uid ||
    session.line_items?.data.length !== 1 ||
    session.line_items.data[0].price?.id !== price(order.plan) ||
    session.currency !== 'eur'
  )
    throw Error('invalid_session');
  if (session.status === 'expired') {
    await command('expire', uid, { order: order.id });
    return;
  }
  if (session.status !== 'complete') return;
  if (order.plan === 'six_month_pass') {
    const intent = session.payment_intent as Stripe.PaymentIntent | null;
    if (session.payment_status !== 'paid') {
      if (failedPayment(intent?.status)) {
        await command('expire', uid, { order: order.id });
        return 'expired';
      }
      return;
    }
    if (!intent) throw Error('invalid_payment');
    const charge = intent.latest_charge as Stripe.Charge;
    if (
      !charge?.paid ||
      charge.amount_captured !== 5000 ||
      charge.currency !== 'eur' ||
      charge.customer !== order.customer
    )
      throw Error('invalid_payment');
    await command('apply', uid, {
      order: order.id,
      generation: order.generation,
      event,
      payment: intent.id,
      start: new Date(charge.created * 1000),
      ...(await chargeState(api, charge)),
    });
    return;
  }
  const sub = session.subscription as Stripe.Subscription;
  if (!sub || sub.customer !== order.customer || sub.metadata.order !== order.id)
    throw Error('invalid_subscription');
  const terms = { subscription: sub.id, status: sub.status, ending: sub.cancel_at_period_end };
  for await (const invoice of api.invoices.list({ subscription: sub.id, status: 'paid', limit: 50 })) {
    const line = invoice.lines.data.find(
      (l) => l.price?.id === price('monthly') && l.type === 'subscription',
    );
    const chargeId = objectId(invoice.charge);
    if (!line || !chargeId || invoice.currency !== 'eur' || invoice.amount_paid !== 1000) continue;
    const charge = await api.charges.retrieve(chargeId);
    if (!charge.paid || charge.customer !== order.customer) throw Error('invalid_charge');
    await command('apply', uid, {
      order: order.id,
      generation: order.generation,
      event: event + ':' + invoice.id,
      payment: invoice.id,
      start: new Date(line.period.start * 1000),
      end: new Date(line.period.end * 1000),
      ...(await chargeState(api, charge)),
    });
  }
  await command('apply', uid, {
    order: order.id,
    generation: order.generation,
    event: event + ':subscription',
    ...terms,
  });
}

export async function recoverSession(api: Stripe, order: Order, uid: string, customer: string) {
  if (!order.session_id && Date.now() - Date.parse(order.created_at) > 23 * 3600000) {
    for await (const session of api.checkout.sessions.list({
      customer,
      created: { gte: Math.floor(Date.parse(order.created_at) / 1000) - 10 },
      limit: 100,
    })) {
      if (session.metadata?.order === order.id) return session;
    }
  }
  const dest = order.site + '/premiumReturn';
  const query = order.native_return ? 'native=1&' : '';
  const session = order.session_id
    ? await api.checkout.sessions.retrieve(order.session_id)
    : await api.checkout.sessions.create(
        {
          customer,
          client_reference_id: uid,
          metadata: { order: order.id },
          line_items: [{ price: price(order.plan), quantity: 1 }],
          mode: order.plan === 'monthly' ? 'subscription' : 'payment',
          ...(order.plan === 'monthly'
            ? { subscription_data: { metadata: { order: order.id } } }
            : { payment_intent_data: { metadata: { order: order.id } } }),
          success_url: dest + '?' + query + 'success=1',
          cancel_url: dest + '?' + query + 'cancel=1',
        },
        { idempotencyKey: 'checkout-' + order.id },
      );
  return session;
}
