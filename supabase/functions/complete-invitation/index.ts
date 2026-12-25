import { createClient } from 'npm:@supabase/supabase-js@2';
import { configuredAppOrigin, preflight, reply } from '../_shared/http.ts';

Deno.serve(async req => {
  const appOrigin = configuredAppOrigin();
  if (!appOrigin) return reply({ error: 'service_configuration' }, 503);
  if (req.method === 'OPTIONS') return preflight(appOrigin);
  if (req.method !== 'POST') return reply({ error: 'not_found' }, 404, appOrigin);

  const jwt = req.headers.get('Authorization')?.replace(/^Bearer\s+/i,'');
  if (!jwt) return reply({error:'unauthorized'},401,appOrigin);
  const url = Deno.env.get('SUPABASE_URL')!, anon = Deno.env.get('SUPABASE_ANON_KEY')!, service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const userClient = createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}}), {data:{user},error} = await userClient.auth.getUser(jwt);
  if (error || !user || !user.email || !user.email_confirmed_at) return reply({error:'unauthorized'},401,appOrigin);
  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:invite}=await admin.from('private_space_invitations').select('id').eq('auth_user_id',user.id).eq('email',user.email.toLowerCase()).eq('status','awaiting_auth').gt('expires_at',new Date().toISOString()).maybeSingle();
  if(!invite) return reply({error:'invalid_invitation'},403,appOrigin);
  const {data:complete,error:completeError}=await admin.rpc('finalize_private_invitation',{invitation_id:invite.id,confirmed_user_id:user.id,confirmed_email:user.email});
  if(completeError || !complete) return reply({error:'invalid_invitation'},403,appOrigin);
  return reply({authorized:true},200,appOrigin);
});
