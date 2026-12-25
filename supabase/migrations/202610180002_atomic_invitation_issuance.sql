-- Atomically enforce an hourly owner invitation quota and persist the invitation
-- in the same database transaction. Browser roles cannot invoke or mutate this.
create table if not exists private.private_space_invitation_limits (
  owner_id uuid not null references auth.users(id) on delete cascade,
  issued_at timestamptz[] not null default '{}',
  check (cardinality(issued_at) <= 10),
  primary key (owner_id)
);
alter table private.private_space_invitation_limits enable row level security;
revoke all on private.private_space_invitation_limits from public, anon, authenticated;

create or replace function public.issue_private_space_invitation(
  p_owner_id uuid,
  p_space_id uuid,
  p_email text,
  p_token_hash text,
  p_expiry_days integer
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public, private
as $$
declare
  invitation_id uuid;
  quota_times timestamptz[];
  active_times timestamptz[];
  request_time timestamptz;
begin
  if p_space_id is null or p_email is null or p_email <> lower(p_email) or length(p_email) > 254
     or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$'
     or p_expiry_days is null or p_expiry_days < 1 or p_expiry_days > 7 then
    raise exception using errcode = '22023', message = 'invalid_invitation';
  end if;
  if not exists (
    select 1 from public.private_space_memberships m
    where m.space_id = p_space_id and m.user_id = p_owner_id
      and m.role = 'owner' and m.status = 'active'
  ) then
    raise exception using errcode = '42501', message = 'unauthorized';
  end if;

  insert into private.private_space_invitation_limits(owner_id, issued_at)
  values (p_owner_id, '{}'::timestamptz[]) on conflict(owner_id) do nothing;
  select issued_at into quota_times from private.private_space_invitation_limits
  where owner_id = p_owner_id for update;
  request_time := clock_timestamp();
  select coalesce(array_agg(event_time), '{}'::timestamptz[]) into active_times
  from unnest(quota_times) as previous(event_time)
  where event_time > request_time - interval '1 hour';
  if cardinality(active_times) >= 10 then
    raise exception using errcode = 'P0001', message = 'invitation_rate_limited';
  end if;
  update private.private_space_invitation_limits
    set issued_at = array_append(active_times, request_time)
    where owner_id = p_owner_id;

  insert into public.private_space_invitations(space_id,email,role,token_hash,status,expires_at,created_by)
  values (p_space_id,p_email,'member',p_token_hash,'issued',clock_timestamp()+make_interval(days => p_expiry_days),p_owner_id)
  returning id into invitation_id;
  return invitation_id;
end;
$$;

revoke all on function public.issue_private_space_invitation(uuid,uuid,text,text,integer) from public, anon, authenticated;
grant execute on function public.issue_private_space_invitation(uuid,uuid,text,text,integer) to service_role;
