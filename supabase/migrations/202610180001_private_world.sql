-- Aurora Phase 4. Applies only to new, isolated private-world tables/bucket.
create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.private_spaces (
  id uuid primary key,
  name text not null default 'Our Little World',
  created_at timestamptz not null default now()
);
insert into public.private_spaces(id) values ('00000000-0000-4000-8000-000000000001') on conflict do nothing;

create table if not exists public.private_space_memberships (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.private_spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check(role in ('owner','member')),
  status text not null default 'active' check(status in ('active','revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(space_id,user_id)
);
create index if not exists private_memberships_user_space_idx on public.private_space_memberships(user_id,space_id);

create table if not exists public.private_space_invitations (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.private_spaces(id) on delete cascade,
  email text not null,
  role text not null default 'member' check(role = 'member'),
  token_hash text not null unique,
  status text not null default 'issued' check(status in ('issued','provisioning','awaiting_auth','redeemed','revoked','expired')),
  auth_user_id uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  redeemed_at timestamptz,
  check(email = lower(email))
);
create index if not exists private_invitations_space_email_idx on public.private_space_invitations(space_id,email,status);

create table if not exists public.private_space_entries (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.private_spaces(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function private.is_active_member(target_space uuid)
returns boolean language sql stable security definer set search_path = pg_catalog, public
as $$ select exists(select 1 from public.private_space_memberships m where m.space_id=target_space and m.user_id=auth.uid() and m.status='active') $$;
create or replace function private.is_space_owner(target_space uuid)
returns boolean language sql stable security definer set search_path = pg_catalog, public
as $$ select exists(select 1 from public.private_space_memberships m where m.space_id=target_space and m.user_id=auth.uid() and m.status='active' and m.role='owner') $$;
revoke all on function private.is_active_member(uuid), private.is_space_owner(uuid) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_active_member(uuid), private.is_space_owner(uuid) to authenticated;

alter table public.private_spaces enable row level security;
alter table public.private_space_memberships enable row level security;
alter table public.private_space_invitations enable row level security;
alter table public.private_space_entries enable row level security;
drop policy if exists spaces_member_read on public.private_spaces;
drop policy if exists membership_self_read on public.private_space_memberships;
drop policy if exists entries_member_read on public.private_space_entries;
create policy spaces_member_read on public.private_spaces for select to authenticated using(private.is_active_member(id));
create policy membership_self_read on public.private_space_memberships for select to authenticated using(user_id=auth.uid());
create policy entries_member_read on public.private_space_entries for select to authenticated using(private.is_active_member(space_id));
-- No client INSERT/UPDATE/DELETE policies: membership/invitation administration is trusted-server only.
grant select on public.private_spaces, public.private_space_memberships, public.private_space_entries to authenticated;
revoke all on public.private_space_invitations from anon, authenticated;
revoke insert,update,delete on public.private_spaces, public.private_space_memberships, public.private_space_entries from anon, authenticated;

-- Atomic, service-role-only finalization after Auth confirms the invited user's email.
create or replace function public.finalize_private_invitation(invitation_id uuid, confirmed_user_id uuid, confirmed_email text)
returns boolean language plpgsql security definer set search_path = pg_catalog, public
as $$
declare inv public.private_space_invitations%rowtype;
begin
  select * into inv from public.private_space_invitations where id=invitation_id for update;
  if not found or inv.status <> 'awaiting_auth' or inv.expires_at <= now()
     or inv.auth_user_id <> confirmed_user_id or inv.email <> lower(confirmed_email) then return false; end if;
  insert into public.private_space_memberships(space_id,user_id,role,status)
    values(inv.space_id,confirmed_user_id,inv.role,'active') on conflict(space_id,user_id) do nothing;
  update public.private_space_invitations set status='redeemed', redeemed_at=now() where id=inv.id;
  return true;
end $$;
revoke all on function public.finalize_private_invitation(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.finalize_private_invitation(uuid,uuid,text) to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('private-world-media','private-world-media',false,10485760,array['image/jpeg','image/png','image/webp','image/avif'])
on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists private_world_media_read on storage.objects;
drop policy if exists private_world_media_insert on storage.objects;
create policy private_world_media_read on storage.objects for select to authenticated
using(bucket_id='private-world-media' and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
and private.is_active_member(((storage.foldername(name))[1])::uuid));
create policy private_world_media_insert on storage.objects for insert to authenticated
with check(bucket_id='private-world-media' and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
and private.is_active_member(((storage.foldername(name))[1])::uuid));
