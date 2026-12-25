begin;
create extension if not exists pgtap with schema extensions;
select plan(2);

insert into auth.users(id,instance_id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
values ('30000000-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000000','authenticated','authenticated','aurora-owner@example.test','',now(),'{}','{}',now(),now())
on conflict(id) do nothing;
insert into public.private_space_memberships(space_id,user_id,role,status)
values ('00000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','owner','active')
on conflict(space_id,user_id) do update set role='owner',status='active';

select is((
  select count(*) from (
    select public.issue_private_space_invitation(
      '30000000-0000-4000-8000-000000000001',
      '00000000-0000-4000-8000-000000000001',
      'quota-' || n || '@example.test',
      md5('aurora-quota-a-' || n) || md5('aurora-quota-b-' || n),
      3
    ) as invitation_id
    from generate_series(1,10) as attempt(n)
  ) as issued where invitation_id is not null
), 10::bigint, 'ten invitations within the rolling hour are accepted');

select throws_ok(
  $$ select public.issue_private_space_invitation(
    '30000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000001',
    'eleventh@example.test', repeat('f',64), 3
  ) $$,
  'P0001', 'invitation_rate_limited', 'the eleventh invitation is rejected'
);

select * from finish();
rollback;
