-- Account deletion requests
-- Run this in the Supabase SQL editor after website/supabase/admin.sql.
--
-- Users can only submit a pending request from the app; nothing is deleted
-- until a Haven admin approves the request from the admin website.

begin;

create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  reason text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null
);

-- Only one pending request per user. Rejected requests can be re-submitted.
create unique index if not exists account_deletion_requests_one_pending_per_user
  on public.account_deletion_requests(user_id)
  where status = 'pending';

create index if not exists idx_account_deletion_requests_status
  on public.account_deletion_requests(status, created_at desc);

alter table public.account_deletion_requests enable row level security;

revoke all on table public.account_deletion_requests from anon;
grant select, insert, delete, update on table public.account_deletion_requests to authenticated;

-- Users may submit a pending request for their own account only.
drop policy if exists "users request own account deletion"
  on public.account_deletion_requests;
create policy "users request own account deletion"
  on public.account_deletion_requests for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and reviewed_at is null
    and reviewed_by is null
  );

-- Users can see their own request (used by the app to show the pending state).
drop policy if exists "users read own account deletion request"
  on public.account_deletion_requests;
create policy "users read own account deletion request"
  on public.account_deletion_requests for select to authenticated
  using (user_id = auth.uid());

-- Users can cancel their own pending request before it is reviewed.
drop policy if exists "users cancel own account deletion request"
  on public.account_deletion_requests;
create policy "users cancel own account deletion request"
  on public.account_deletion_requests for delete to authenticated
  using (user_id = auth.uid() and status = 'pending');

-- Admins read every request and can reject them from the website dashboard.
-- Approving happens by deleting the auth user with admin_delete_user(), which
-- cascades the profile and this request row.
drop policy if exists "admins read account deletion requests"
  on public.account_deletion_requests;
create policy "admins read account deletion requests"
  on public.account_deletion_requests for select to authenticated
  using (public.is_admin());

drop policy if exists "admins update account deletion requests"
  on public.account_deletion_requests;
create policy "admins update account deletion requests"
  on public.account_deletion_requests for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

notify pgrst, 'reload schema';

commit;
