import { createClient } from 'npm:@supabase/supabase-js@2';
import { configuredAppOrigin, digest, preflight, reply } from '../_shared/http.ts';

Deno.serve(async req => {
  const appOrigin = configuredAppOrigin();
  if (!appOrigin) return reply({ error: 'service_configuration' }, 503);
  if (req.method === 'OPTIONS') return preflight(appOrigin);
  if (req.method !== 'POST') return reply({ error: 'not_found' }, 404, appOrigin);

  let body: { token?: string; email?: string };
  try { body = await req.json(); } catch { return reply({ error: 'invalid_invitation' }, 400, appOrigin); }
  if (!body.token || body.token.length !== 43 || !/^[A-Za-z0-9_-]{43}$/.test(body.token) || !body.email) {
    return reply({ error: 'invalid_invitation' }, 400, appOrigin);
  }
  const email = body.email.trim().toLowerCase(), url = Deno.env.get('SUPABASE_URL')!, service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } }), tokenHash = await digest(body.token);
  const { data: invite } = await admin.from('private_space_invitations').select('id,email,space_id,expires_at').eq('token_hash',tokenHash).eq('status','issued').eq('email',email).gt('expires_at',new Date().toISOString()).maybeSingle();
  if (!invite) return reply({ error: 'invalid_invitation' }, 400, appOrigin);
  const { data: claimed, error: claimError } = await admin.from('private_space_invitations').update({status:'provisioning'}).eq('id',invite.id).eq('status','issued').gt('expires_at',new Date().toISOString()).select('id').maybeSingle();
  if (claimError || !claimed) return reply({ error: 'invalid_invitation' }, 409, appOrigin);

  const { data: provisioned, error: provisionError } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: `${appOrigin}/auth/callback` });
  if (provisionError || !provisioned.user) {
    await admin.from('private_space_invitations').update({status: new Date(invite.expires_at) <= new Date() ? 'expired' : 'issued'}).eq('id',invite.id).eq('status','provisioning');
    return reply({ error: 'provisioning_failed' }, 400, appOrigin);
  }
  const { data: updated, error: updateError } = await admin.from('private_space_invitations').update({status:'awaiting_auth',auth_user_id:provisioned.user.id}).eq('id',invite.id).eq('status','provisioning').select('id').maybeSingle();
  if (updateError || !updated) {
    await admin.auth.admin.deleteUser(provisioned.user.id);
    await admin.from('private_space_invitations').update({status:'issued',auth_user_id:null}).eq('id',invite.id).eq('status','provisioning');
    return reply({ error: 'provisioning_failed' }, 500, appOrigin);
  }
  return reply({ accepted: true }, 200, appOrigin);
});
