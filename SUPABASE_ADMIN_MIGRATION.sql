-- ============================================================
-- FlockVestAI — Admin Dashboard SQL Migration
-- Paste this into Supabase Dashboard > SQL Editor
-- Run AFTER the main SUPABASE_MIGRATIONS.sql
-- ============================================================

-- ────────────────────────────────────────────────────────────
-- 1. ADMIN_USERS TABLE
--    Stores which user IDs have admin access.
--    You manually INSERT your own user ID here.
-- ────────────────────────────────────────────────────────────
create table if not exists public.admin_users (
  id         uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now()
);

-- Only admins can read the admin_users table
alter table public.admin_users enable row level security;

create policy "Admin users can read admin list"
  on public.admin_users for select
  using (auth.uid() = id);


-- ────────────────────────────────────────────────────────────
-- 2. ADMIN READ POLICIES
--    Allow admins to read ALL rows in every table.
--    Uses a security-definer helper function so the check
--    does not recurse.
-- ────────────────────────────────────────────────────────────
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.admin_users where id = auth.uid()
  );
$$ language sql security definer stable;

-- profiles — admins can read everyone
create policy "Admins can read all profiles"
  on public.profiles for select
  using (public.is_admin());

-- simulator_runs — admins can read all
create policy "Admins can read all simulator runs"
  on public.simulator_runs for select
  using (public.is_admin());

-- chat_messages — admins can read all
create policy "Admins can read all chat messages"
  on public.chat_messages for select
  using (public.is_admin());

-- leaderboard_entries — already public (no extra policy needed)


-- ────────────────────────────────────────────────────────────
-- 3. GRANT YOURSELF ADMIN ACCESS
--    Replace 'YOUR-USER-UUID-HERE' with your actual Supabase
--    user ID (find it in Authentication > Users in the dashboard).
-- ────────────────────────────────────────────────────────────
-- insert into public.admin_users (id) values ('YOUR-USER-UUID-HERE');
