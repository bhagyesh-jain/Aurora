begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users(id,instance_id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
values
 ('10000000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','aurora-member@example.test','',now(),'{}','{}',now(),now()),
 ('10000000-0000-4000-8000-000000000002','00000000-0000-0000-0000-000000000000','authenticated','authenticated','aurora-outsider@example.test','',now(),'{}','{}',now(),now())
on conflict(id) do nothing;
insert into public.private_spaces(id,name) values ('00000000-0000-4000-8000-000000000002','Other Space') on conflict do nothing;
insert into public.private_space_memberships(space_id,user_id,role,status) values
 ('00000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','member','active'),
 ('00000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002','member','active');
insert into public.private_space_entries(space_id) values
 ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
insert into public.private_space_invitations(space_id,email,token_hash,expires_at)
values ('00000000-0000-4000-8000-000000000001','unused@example.test',repeat('a',64),now()+interval '1 day');
insert into public.private_space_invitations(id,space_id,email,token_hash,status,expires_at,auth_user_id) values
 ('20000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001','wrong-email@example.test',repeat('b',64),'awaiting_auth',now()+interval '1 day','10000000-0000-4000-8000-000000000001'),
 ('20000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000001','expired@example.test',repeat('c',64),'awaiting_auth',now()-interval '1 day','10000000-0000-4000-8000-000000000001'),
 ('20000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001','revoked@example.test',repeat('d',64),'revoked',now()+interval '1 day','10000000-0000-4000-8000-000000000001');

set local role anon;
select is((select count(*) from public.private_spaces),0::bigint,'anonymous cannot read private spaces');
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
select is((select count(*) from public.private_space_entries),1::bigint,'member sees only their space entries');
select is((select count(*) from public.private_space_memberships where user_id='10000000-0000-4000-8000-000000000002'),0::bigint,'member cannot read another user membership');
select is((select count(*) from public.private_space_invitations),0::bigint,'authenticated member cannot read invitations');
select ok(not has_table_privilege(current_user,'public.private_space_memberships','UPDATE'),'member has no update grant to elevate role');
reset role;

update public.private_space_memberships set status='revoked' where user_id='10000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
select is((select count(*) from public.private_space_entries),0::bigint,'revoked member loses private entry access');
select is((select count(*) from public.private_spaces),0::bigint,'revoked member loses space access');
select ok(not has_table_privilege(current_user,'public.private_space_invitations','SELECT'),'invitation data is not granted to clients');
reset role;

select is(public.finalize_private_invitation('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','different@example.test'),false,'wrong recipient cannot finalize invitation');
select is(public.finalize_private_invitation('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000001','expired@example.test'),false,'expired invitation cannot finalize');
select is(public.finalize_private_invitation('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000001','revoked@example.test'),false,'revoked invitation cannot finalize');
select ok(not (select public from storage.buckets where id='private-world-media'),'future private media bucket is not public');
select ok((select count(*)=2 from pg_policies where schemaname='storage' and tablename='objects' and policyname like 'private_world_media_%'),'storage has scoped read and insert policies');

select * from finish();
rollback;
