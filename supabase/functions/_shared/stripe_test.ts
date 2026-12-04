import { strict as assert } from 'node:assert';
import Stripe from 'npm:stripe@16.12.0';
import { recoverSession, chargeState, failedPayment, type Order } from './stripe.ts';

Deno.test('Hosted checkout sends the approved prices, distinct modes and stable retry key', async () => {
  Deno.env.set('STRIPE_PRICE_MONTHLY', 'price_fixture_monthly');
  Deno.env.set('STRIPE_PRICE_PASS', 'price_fixture_pass');
  const fixture = {
    id: 'o1',
    customer: 'c1',
    account: 'u1',
    session_id: null,
    created_at: new Date().toISOString(),
    site: 'https://test.example',
    native_return: true,
  } as Order;
  const requests: { args: Stripe.Checkout.SessionCreateParams; key: Stripe.RequestOptions }[] = [];
  const api = {
    checkout: {
      sessions: {
        create: (args: Stripe.Checkout.SessionCreateParams, key: Stripe.RequestOptions) => {
          requests.push({ args, key });
          return Promise.resolve({ id: 'cs_fixture' });
        },
      },
    },
  } as unknown as Stripe;
  for (const plan of ['monthly', 'six_month_pass'])
    await recoverSession(api, { ...fixture, plan }, 'u1', 'c1');
  assert.deepEqual(
    requests.map((r) => [r.args.mode, r.args.line_items?.[0].price]),
    [
      ['subscription', 'price_fixture_monthly'],
      ['payment', 'price_fixture_pass'],
    ],
  );
  assert.equal(requests[0].args.success_url, 'https://test.example/premiumReturn?native=1&success=1');
  assert.equal(requests[0].key.idempotencyKey, 'checkout-o1');
  assert.equal(requests[1].args.payment_intent_data?.metadata?.order, 'o1');
});
Deno.test('Refunds and resolved disputes use the authoritative charge', async () => {
  const mock = {
    disputes: { list: () => Promise.resolve({ data: [{ status: 'won' }] }) },
  } as unknown as Stripe;
  const payment = { id: 'ch_fixture', refunded: false, disputed: true, amount_refunded: 1 } as Stripe.Charge;
  assert.deepEqual(await chargeState(mock, payment), { charge: 'ch_fixture', blocked: false, partial: true });
  assert.equal((await chargeState(mock, { ...payment, refunded: true })).blocked, true);
});
Deno.test('Only terminal unpaid checkout failures release a one-time order', () => {
  assert.equal(failedPayment('processing'), false);
  assert.equal(failedPayment('requires_action'), false);
  assert.equal(failedPayment(undefined), false);
  assert.equal(failedPayment('canceled'), true);
  assert.equal(failedPayment('requires_payment_method'), true);
});
