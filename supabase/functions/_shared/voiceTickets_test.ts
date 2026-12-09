import { strict as assert } from 'node:assert';
import { issueVoiceTicket, redeemVoiceTicket } from './voiceTickets.ts';
import type { createAdminClient } from './guards.ts';

function fixture() {
  const tickets = new Map<string, string>();
  let enabled = true;
  const db = {
    auth: { getUser: (token: string) => Promise.resolve({
      data: { user: token === 'valid-session' ? { id: 'account-fixture' } : null },
      error: null,
    }) },
    from: () => ({ select: () => ({ eq: () => ({ single: () => Promise.resolve({
      data: { has_ai: enabled, request_count: 0, last_request_at: null, chat_daily_limit: 20 },
    }) }) }) }),
    rpc: (name: string, args: Record<string, string>) => {
      if (name === 'issue_voice_ticket') tickets.set(args.ticket_digest, args.account_id);
      if (name === 'consume_voice_ticket') {
        const account = tickets.get(args.ticket_digest) ?? null;
        tickets.delete(args.ticket_digest);
        return Promise.resolve({ data: account, error: null });
      }
      return Promise.resolve({ data: null, error: null });
    },
  } as unknown as ReturnType<typeof createAdminClient>;
  return { db, tickets, disable: () => { enabled = false; } };
}
const mint = (db: ReturnType<typeof createAdminClient>, token = 'valid-session') =>
  issueVoiceTicket(new Request('https://voice.example/live', {
    method: 'POST', headers: { authorization: `Bearer ${token}` },
  }), db);
const connect = (ticket: string) => new Request(`https://voice.example/live?ticket=${ticket}`);

Deno.test('Voice ticket requires a verified session and stores only its digest', async () => {
  const { db, tickets } = fixture();
  assert.equal((await mint(db, 'invalid')).status, 401);
  assert.equal(tickets.size, 0);
  const response = await mint(db);
  const { ticket, expires_in } = await response.json();
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(expires_in, 60);
  assert.match(ticket, /^[0-9a-f]{64}$/);
  assert.equal(tickets.has(ticket), false);
  assert.equal(tickets.size, 1);
});
Deno.test('Only one simultaneous redemption succeeds; reconnect needs a fresh ticket', async () => {
  const { db } = fixture();
  const { ticket } = await (await mint(db)).json();
  const results = await Promise.all([redeemVoiceTicket(connect(ticket), db), redeemVoiceTicket(connect(ticket), db)]);
  assert.deepEqual(results.map((r) => r.ok).sort(), [false, true]);
  const next = await (await mint(db)).json();
  assert.notEqual(next.ticket, ticket);
  assert.equal((await redeemVoiceTicket(connect(next.ticket), db)).ok, true);
});
Deno.test('Redemption rechecks AI access and rejects legacy session URLs', async () => {
  const { db, disable, tickets } = fixture();
  const { ticket } = await (await mint(db)).json();
  const legacy = await redeemVoiceTicket(new Request(`https://voice.example/live?access_token=valid-session&ticket=${ticket}`), db);
  assert.equal(legacy.ok, false);
  assert.equal(tickets.size, 1);
  disable();
  const denied = await redeemVoiceTicket(connect(ticket), db);
  assert.equal(denied.ok, false);
  if (!denied.ok) assert.equal(denied.status, 403);
  assert.equal(tickets.size, 0);
});
