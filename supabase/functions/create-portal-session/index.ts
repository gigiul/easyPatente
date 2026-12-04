import { authenticated, command, returnBase, stripe } from '../_shared/stripe.ts';
Deno.serve(
  authenticated(async (req, uid) => {
    const { customer } = await command('buyer', uid);
    if (!customer) throw Error('unavailable');
    const session = await stripe().billingPortal.sessions.create({
      customer,
      return_url: returnBase(req) + '/premiumReturn',
    });
    return { url: session.url };
  }),
);
