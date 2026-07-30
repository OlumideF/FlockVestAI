-- ============================================================
-- FlockVestAI — Admin Dashboard SQL Migration
-- SAFE TO RE-RUN: uses DROP IF EXISTS before every policy
--
-- Paste ALL of this into Supabase Dashboard → SQL Editor
-- and click RUN.
-- ============================================================


-- ────────────────────────────────────────────────────────────
-- 1. ADMIN_USERS TABLE
-- ────────────────────────────────────────────────────────────
create table if not exists public.admin_users (
  id         uuid primary key references auth.users(id) on delete cascade,
  granted_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

drop policy if exists "Admin users can read admin list" on public.admin_users;
create policy "Admin users can read admin list"
  on public.admin_users for select
  using (auth.uid() = id);


-- ────────────────────────────────────────────────────────────
-- 2. is_admin() HELPER FUNCTION
-- ────────────────────────────────────────────────────────────
create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.admin_users where id = auth.uid()
  );
$$ language sql security definer stable;


-- ────────────────────────────────────────────────────────────
-- 3. ADMIN READ POLICIES (drop first so re-run is safe)
-- ────────────────────────────────────────────────────────────

-- profiles
drop policy if exists "Admins can read all profiles" on public.profiles;
create policy "Admins can read all profiles"
  on public.profiles for select
  using (public.is_admin());

-- simulator_runs
drop policy if exists "Admins can read all simulator runs" on public.simulator_runs;
create policy "Admins can read all simulator runs"
  on public.simulator_runs for select
  using (public.is_admin());

-- chat_messages
drop policy if exists "Admins can read all chat messages" on public.chat_messages;
create policy "Admins can read all chat messages"
  on public.chat_messages for select
  using (public.is_admin());

-- leaderboard_entries is already publicly readable — no extra policy needed.


-- ────────────────────────────────────────────────────────────
-- 4. GRANT YOURSELF ADMIN ACCESS
--    1. Go to Supabase → Authentication → Users
--    2. Copy your user UUID
--    3. Replace YOUR-USER-UUID-HERE below and uncomment the line
-- ────────────────────────────────────────────────────────────
-- insert into public.admin_users (id)
-- values ('YOUR-USER-UUID-HERE')
-- on conflict (id) do nothing;
