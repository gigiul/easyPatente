import { createAdminClient } from '../_shared/guards.ts';
import { corsHeaders, json } from '../_shared/cors.ts';
import { validProperties } from '../_shared/eventCatalog.ts';
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({}, 405);
  const reader = req.body?.getReader();
  if (!reader) return json({}, 400);
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 16384) {
        await reader.cancel();
        return json({}, 413);
      }
      parts.push(value);
    }
    const body = JSON.parse(new TextDecoder().decode(Uint8Array.from(parts.flatMap((p) => Array.from(p)))));
    if (
      !body ||
      Object.keys(body).some((k) => !['v', 'action', 'token', 'batch'].includes(k)) ||
      body.v !== 1 ||
      !['batch', 'status', 'accept', 'link', 'revoke'].includes(body.action)
    )
      return json({}, 400);
    if (body.token != null && !/^[a-f0-9-]{72}$/.test(body.token)) return json({}, 400);
    if (
      body.action === 'batch' &&
      (!Array.isArray(body.batch) ||
        !body.batch.length ||
        body.batch.length > 20 ||
        body.batch.some(
          (e: Record<string, unknown>) =>
            !e ||
            Object.keys(e).sort().join() !== 'id,name,platform,properties,release' ||
            !/^[a-f0-9-]{36}$/.test(String(e.id)) ||
            !['web', 'ios', 'android'].includes(String(e.platform)) ||
            !/^\d+\.\d+\.\d+$/.test(String(e.release)) ||
            ['first_login', 'checkout_created', 'purchase_confirmed'].includes(String(e.name)) ||
            !validProperties(String(e.name), e.properties),
        ))
    )
      return json({}, 400);
    const db = createAdminClient();
    let account: string | null = null;
    const bearer = req.headers.get('authorization')?.replace(/^Bearer /i, '');
    if (bearer && bearer !== Deno.env.get('SUPABASE_ANON_KEY') && !bearer.startsWith('sb_publishable_')) {
      const { data, error } = await db.auth.getUser(bearer);
      if (error || !data.user) return json({}, 401);
      account = data.user.id;
    }
    const { data, error } = await db.rpc('product_ingest', {
      action: body.action,
      account_id: account,
      token: body.token ?? null,
      batch: body.batch ?? [],
    });
    if (error) return json({}, error.message === 'quota' ? 429 : error.message === 'disabled' ? 503 : 403);
    return json(data);
  } catch {
    return json({}, 400);
  }
});
