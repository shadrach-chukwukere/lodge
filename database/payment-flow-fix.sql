-- Haven payment-flow hardening
-- Run once against the production Supabase project.
--
-- 1. Pin the Normal Plan to an explicit monthly billing period so the
--    entitlement trigger (haven_hardening.sql) never silently defaults.
-- 2. Add a per tx_ref rate-limit table so the public verify-payment
--    endpoint cannot be used to hammer Flutterwave.

-- 1. Production plan: ₦5 / 30 days, explicitly monthly.
update public.subscription_plans
set billing_period = 'monthly',
    price_ngn = 5,
    currency = 'NGN',
    is_active = true
where name = 'Normal Plan'
  and (billing_period is null or trim(billing_period) = '');

-- 2. Rate-limit table for verify-payment (service_role writes only).
create table if not exists public.payment_rate_limits (
  tx_ref text primary key,
  last_verified_at timestamptz not null default now(),
  check_count integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.payment_rate_limits enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'payment_rate_limits'
      and policyname = 'service role manages rate limits'
  ) then
    create policy "service role manages rate limits"
      on public.payment_rate_limits
      for all
      to service_role
      using (true)
      with check (true);
  end if;
end $$;
