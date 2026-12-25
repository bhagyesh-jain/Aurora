import { createClient } from 'npm:@supabase/supabase-js@2';
import { configuredAppOrigin, digest, preflight, randomToken, reply } from '../_shared/http.ts';

Deno.serve(async req => {
  const appOrigin = configuredAppOrigin();
  if (!appOrigin) return reply({ error: 'service_configuration' }, 503);
  if (req.method === 'OPTIONS') return preflight(appOrigin);
  if (req.method !== 'POST') return reply({ error: 'not_found' }, 404, appOrigin);

  const url = Deno.env.get('SUPABASE_URL')!, anon = Deno.env.get('SUPABASE_ANON_KEY')!, service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const jwt = req.headers.get('Authorization')?.replace(/^Bearer\s+/i,'');
  if (!jwt) return reply({ error: 'unauthorized' }, 401, appOrigin);
  const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: { user }, error: authError } = await authClient.auth.getUser(jwt);
  if (authError || !user) return reply({ error: 'unauthorized' }, 401, appOrigin);

  let body: { email?: string; spaceId?: string; expiresInDays?: number };
  try { body = await req.json(); } catch { return reply({ error: 'invalid_request' }, 400, appOrigin); }
  const email = body.email?.trim().toLowerCase(), spaceId = body.spaceId;
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !spaceId || !/^[0-9a-f-]{36}$/i.test(spaceId)) {
    return reply({ error: 'invalid_request' }, 400, appOrigin);
  }
  const requestedDays = body.expiresInDays === undefined ? 3 : Number(body.expiresInDays);
  if (!Number.isInteger(requestedDays) || requestedDays < 1 || requestedDays > 7) return reply({ error: 'invalid_request' }, 400, appOrigin);

  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: owner } = await admin.from('private_space_memberships').select('id').eq('space_id', spaceId).eq('user_id', user.id).eq('role','owner').eq('status','active').maybeSingle();
  if (!owner) return reply({ error: 'unauthorized' }, 403, appOrigin);

  const token = randomToken();
  const { data: invitationId, error } = await admin.rpc('issue_private_space_invitation', {
    p_owner_id: user.id,
    p_space_id: spaceId,
    p_email: email,
    p_token_hash: await digest(token),
    p_expiry_days: requestedDays,
  });
  if (error?.message === 'invitation_rate_limited') return reply({ error: 'rate_limited' }, 429, appOrigin);
  if (error || !invitationId) return reply({ error: 'invitation_failed' }, 500, appOrigin);
  return reply({ invitationUrl: `${appOrigin}/invite#token=${encodeURIComponent(token)}` }, 200, appOrigin);
});
