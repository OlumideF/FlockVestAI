-- ============================================================
-- FlockVestAI — Supabase SQL Migrations
-- Paste each block into the Supabase Dashboard > SQL Editor
-- Run them in order: 1 → 2 → 3 → 4
-- ============================================================


-- ────────────────────────────────────────────────────────────
-- 1. PROFILES TABLE
-- ────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  full_name       text not null default '',
  country         text not null default '',
  farm_type       text not null default 'Not started yet',
  joined_at       timestamptz not null default now(),
  avatar_url      text,
  total_revenue   numeric(12,2) not null default 0,
  current_stock   integer not null default 0,
  roi_percentage  numeric(6,2) not null default 0
);

-- Enable Row Level Security
alter table public.profiles enable row level security;

-- Policies
create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can delete their own profile"
  on public.profiles for delete
  using (auth.uid() = id);

-- Auto-create profile row when a new user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, country, farm_type)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'country', ''),
    coalesce(new.raw_user_meta_data->>'farm_type', 'Not started yet')
  );
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- ────────────────────────────────────────────────────────────
-- 2. SIMULATOR_RUNS TABLE
-- ────────────────────────────────────────────────────────────
create table if not exists public.simulator_runs (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  farm_type         text not null,
  starting_stock    integer not null,
  grow_out_period   integer not null,
  feed_cost         numeric(10,2) not null,
  sale_price        numeric(10,2) not null,
  mortality_rate    numeric(5,2) not null,
  projected_revenue numeric(12,2) not null,
  net_profit        numeric(12,2) not null,
  roi_percentage    numeric(6,2) not null,
  created_at        timestamptz not null default now()
);

alter table public.simulator_runs enable row level security;

create policy "Users can view their own simulator runs"
  on public.simulator_runs for select
  using (auth.uid() = user_id);

create policy "Users can insert their own simulator runs"
  on public.simulator_runs for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own simulator runs"
  on public.simulator_runs for delete
  using (auth.uid() = user_id);


-- ────────────────────────────────────────────────────────────
-- 3. CHAT_MESSAGES TABLE
-- ────────────────────────────────────────────────────────────
create table if not exists public.chat_messages (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       text not null check (role in ('user', 'assistant')),
  content    text not null,
  created_at timestamptz not null default now()
);

alter table public.chat_messages enable row level security;

create policy "Users can view their own chat messages"
  on public.chat_messages for select
  using (auth.uid() = user_id);

create policy "Users can insert their own chat messages"
  on public.chat_messages for insert
  with check (auth.uid() = user_id);

create policy "Users can delete their own chat messages"
  on public.chat_messages for delete
  using (auth.uid() = user_id);


-- ────────────────────────────────────────────────────────────
-- 4. LEADERBOARD_ENTRIES TABLE
-- ────────────────────────────────────────────────────────────
create table if not exists public.leaderboard_entries (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null unique references auth.users(id) on delete cascade,
  farm_type      text not null,
  stock_count    integer not null default 0,
  revenue        numeric(12,2) not null default 0,
  roi_percentage numeric(6,2) not null default 0,
  location       text not null default '',
  updated_at     timestamptz not null default now()
);

alter table public.leaderboard_entries enable row level security;

-- Anyone (including anonymous) can read the leaderboard
create policy "Leaderboard is publicly viewable"
  on public.leaderboard_entries for select
  using (true);

create policy "Users can insert their own leaderboard entry"
  on public.leaderboard_entries for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own leaderboard entry"
  on public.leaderboard_entries for update
  using (auth.uid() = user_id);

create policy "Users can delete their own leaderboard entry"
  on public.leaderboard_entries for delete
  using (auth.uid() = user_id);

-- Also allow profiles to be read publicly (for leaderboard join)
create policy "Profiles are publicly viewable for leaderboard"
  on public.profiles for select
  using (true);
