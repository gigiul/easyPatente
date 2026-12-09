import { createAdminClient, guardChatAccess, guardChatUser, type GuardResult } from './guards.ts';
import { json } from './cors.ts';

type AdminClient = ReturnType<typeof createAdminClient>;

async function digestTicket(ticket: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ticket));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Mint with the Auth JWT in the header, never in the WebSocket URL. */
export async function issueVoiceTicket(req: Request, db: AdminClient): Promise<Response> {
  const access = await guardChatAccess(db, req.headers.get('authorization'));
  if (!access.ok) return json(access.body, access.status);
  const ticket = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, '0')).join('');
  const { error } = await db.rpc('issue_voice_ticket', {
    account_id: access.user.id,
    ticket_digest: await digestTicket(ticket),
  });
  if (error) return json({ error: 'Voice ticket unavailable' }, 503);
  const response = json({ ticket, expires_in: 60 });
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

/** The consumed ticket authorizes this voice connection only. Recheck AI rights. */
export async function redeemVoiceTicket(req: Request, db: AdminClient): Promise<GuardResult> {
  const url = new URL(req.url);
  const ticket = url.searchParams.get('ticket');
  if (url.searchParams.has('access_token') || !ticket || !/^[0-9a-f]{64}$/.test(ticket)) {
    return { ok: false, status: 401, body: { error: 'Invalid voice ticket' } };
  }
  const { data: account, error } = await db.rpc('consume_voice_ticket', {
    ticket_digest: await digestTicket(ticket),
  });
  if (error) return { ok: false, status: 503, body: { error: 'Voice ticket unavailable' } };
  if (!account) return { ok: false, status: 401, body: { error: 'Invalid voice ticket' } };
  return guardChatUser(db, account);
}
