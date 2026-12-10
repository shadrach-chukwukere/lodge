-- Haven database hardening and subscription entitlement migration
-- Run this once in the Supabase SQL editor after the existing Haven schema.

begin;

create table if not exists public.agent_entitlements (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan_id uuid references public.subscription_plans(id),
  status text not null check (status in ('inactive', 'pending', 'active', 'expired', 'cancelled')),
  starts_at timestamptz,
  expires_at timestamptz,
  max_listings integer not null default 10 check (max_listings > 0),
  payment_tx_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_agent_entitlements_status
  on public.agent_entitlements(status, expires_at);

alter table public.agent_entitlements enable row level security;

drop policy if exists "users read own entitlement" on public.agent_entitlements;
create policy "users read own entitlement"
  on public.agent_entitlements for select to authenticated
  using (user_id = auth.uid());

create or replace function public.expire_agent_entitlements()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  changed_count integer;
begin
  update public.agent_entitlements
  set status = 'expired',
      updated_at = now()
  where status = 'active'
    and expires_at is not null
    and expires_at <= now();

  get diagnostics changed_count = row_count;
  return changed_count;
end;
$$;

revoke all on function public.expire_agent_entitlements() from public, anon;
grant execute on function public.expire_agent_entitlements() to authenticated;

create or replace function public.activate_agent_entitlement(
  target_user_id uuid,
  target_plan_id uuid,
  tx_ref text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  plan_period text;
  duration interval;
begin
  perform public.expire_agent_entitlements();

  select billing_period into plan_period
  from public.subscription_plans
  where id = target_plan_id
    and is_active = true;

  if not found then
    raise exception 'Active subscription plan not found';
  end if;

  if exists (
    select 1
    from public.agent_entitlements
    where user_id = target_user_id
      and payment_tx_ref = tx_ref
      and status = 'active'
  ) then
    return;
  end if;

  duration :=
    case lower(coalesce(plan_period, ''))
      when 'monthly' then interval '30 days'
      when 'month' then interval '30 days'
      when 'quarterly' then interval '90 days'
      when 'yearly' then interval '365 days'
      when 'year' then interval '365 days'
      else interval '30 days'
    end;

  insert into public.agent_entitlements (
    user_id,
    plan_id,
    status,
    starts_at,
    expires_at,
    max_listings,
    payment_tx_ref,
    updated_at
  )
  values (
    target_user_id,
    target_plan_id,
    'active',
    now(),
    now() + duration,
    10,
    tx_ref,
    now()
  )
  on conflict (user_id) do update
  set plan_id = excluded.plan_id,
      status = 'active',
      starts_at = now(),
      expires_at =
        case
          when public.agent_entitlements.status = 'active'
           and public.agent_entitlements.expires_at > now()
          then public.agent_entitlements.expires_at + duration
          else now() + duration
        end,
      max_listings = excluded.max_listings,
      payment_tx_ref = excluded.payment_tx_ref,
      updated_at = now();

  update public.profiles
  set role = 'agent'
  where id = target_user_id;
end;
$$;

revoke all on function public.activate_agent_entitlement(uuid, uuid, text)
  from public, anon;
grant execute on function public.activate_agent_entitlement(uuid, uuid, text)
  to service_role;

create or replace function public.activate_entitlement_from_payment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'successful'
     and (tg_op = 'INSERT'
          or old.status is distinct from 'successful') then
    perform public.activate_agent_entitlement(
      new.user_id,
      new.plan_id,
      new.tx_ref
    );
  end if;
  return new;
end;
$$;

drop trigger if exists subscription_payment_activate_entitlement
  on public.subscription_payments;

create trigger subscription_payment_activate_entitlement
  after insert or update of status on public.subscription_payments
  for each row execute function public.activate_entitlement_from_payment();

create or replace function public.enforce_agent_entitlement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  entitlement public.agent_entitlements%rowtype;
  active_count integer;
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if new.agent_id <> auth.uid() then
    return new;
  end if;

  perform public.expire_agent_entitlements();

  select *
  into entitlement
  from public.agent_entitlements
  where user_id = auth.uid();

  if new.is_published then
    if not found or entitlement.status <> 'active'
       or entitlement.expires_at is null
       or entitlement.expires_at <= now() then
      raise exception 'An active agent membership is required to publish listings';
    end if;

    select count(*)
    into active_count
    from public.lodges
    where agent_id = auth.uid()
      and is_published = true
      and id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000');

    if active_count >= entitlement.max_listings then
      raise exception 'Listing limit reached';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_agent_entitlement() from public, anon;
grant execute on function public.enforce_agent_entitlement() to authenticated;

drop trigger if exists lodges_enforce_agent_entitlement on public.lodges;
create trigger lodges_enforce_agent_entitlement
  before insert or update of agent_id, is_published on public.lodges
  for each row execute function public.enforce_agent_entitlement();

create or replace view public.my_agent_entitlement as
select *
from public.agent_entitlements
where user_id = auth.uid();

grant select on public.my_agent_entitlement to authenticated;

create table if not exists public.push_delivery_log (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid references auth.users(id),
  recipient_id uuid references auth.users(id),
  push_token text,
  ticket_status text,
  ticket_message text,
  receipt_status text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.push_delivery_log enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "admins manage entitlements" on public.agent_entitlements;
create policy "admins manage entitlements"
  on public.agent_entitlements for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admins manage push delivery log" on public.push_delivery_log;
create policy "admins manage push delivery log"
  on public.push_delivery_log for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.record_push_delivery(
  target_user_id uuid,
  target_token text,
  target_ticket_status text,
  target_ticket_message text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can record broadcast delivery';
  end if;

  insert into public.push_delivery_log (
    sender_id,
    recipient_id,
    push_token,
    ticket_status,
    ticket_message
  )
  values (
    auth.uid(),
    target_user_id,
    target_token,
    target_ticket_status,
    target_ticket_message
  );
end;
$$;

revoke all on function public.record_push_delivery(uuid, text, text, text)
  from public, anon;
grant execute on function public.record_push_delivery(uuid, text, text, text)
  to authenticated;

-- Reconcile successful payments that existed before this migration.
do $$
declare
  payment record;
begin
  for payment in
    select user_id, plan_id, tx_ref
    from public.subscription_payments
    where status = 'successful'
  loop
    begin
      perform public.activate_agent_entitlement(
        payment.user_id,
        payment.plan_id,
        payment.tx_ref
      );
    exception
      when others then
        raise notice 'Could not reconcile payment %: %',
          payment.tx_ref, sqlerrm;
    end;
  end loop;
end;
$$;

notify pgrst, 'reload schema';

commit;
