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


-- ────────────────────────────────────────────────────────────
-- 5. GLOBAL LEADERBOARD SEED DATA
-- Represents smallholder & first-time farmers across all
-- global regions. Run this ONCE after tables are created.
-- ────────────────────────────────────────────────────────────

-- Helper: insert a demo profile + leaderboard entry together
-- using a generated UUID per farmer so they are safe to re-run
-- (each insert uses a fixed UUID; re-running will be a no-op
--  if you add ON CONFLICT DO NOTHING).

insert into public.profiles (id, full_name, country, farm_type, joined_at) values
  -- Africa
  ('11111111-0001-0000-0000-000000000001', 'Amara Diallo',     'Nigeria',      'Broiler Chickens',  '2024-01-15 00:00:00+00'),
  ('11111111-0002-0000-0000-000000000002', 'Kofi Mensah',      'Ghana',         'Layers (Egg Farm)', '2024-02-20 00:00:00+00'),
  ('11111111-0003-0000-0000-000000000003', 'Fatuma Wanjiku',   'Kenya',         'Goats',             '2024-03-05 00:00:00+00'),
  ('11111111-0004-0000-0000-000000000004', 'Tunde Okonkwo',    'Nigeria',       'Catfish',           '2024-04-10 00:00:00+00'),
  ('11111111-0005-0000-0000-000000000005', 'Abebe Girma',      'Ethiopia',      'Pigs',              '2024-05-01 00:00:00+00'),
  ('11111111-0006-0000-0000-000000000006', 'Naledi Dlamini',   'South Africa',  'Quail',             '2024-06-12 00:00:00+00'),
  ('11111111-0007-0000-0000-000000000007', 'Moussa Traoré',    'Senegal',       'Broiler Chickens',  '2024-07-03 00:00:00+00'),
  ('11111111-0008-0000-0000-000000000008', 'Grace Achieng',    'Uganda',        'Layers (Egg Farm)', '2024-08-18 00:00:00+00'),
  ('11111111-0009-0000-0000-000000000009', 'Ibrahim Al-Sayed', 'Egypt',         'Goats',             '2024-09-22 00:00:00+00'),
  ('11111111-0010-0000-0000-000000000010', 'Amina Uwase',      'Rwanda',        'Broiler Chickens',  '2024-10-07 00:00:00+00'),
  -- Asia
  ('11111111-0011-0000-0000-000000000011', 'Priya Sharma',     'India',         'Layers (Egg Farm)', '2024-01-28 00:00:00+00'),
  ('11111111-0012-0000-0000-000000000012', 'Rajiv Patel',      'India',         'Broiler Chickens',  '2024-03-14 00:00:00+00'),
  ('11111111-0013-0000-0000-000000000013', 'Li Wei',           'China',         'Pigs',              '2024-05-19 00:00:00+00'),
  ('11111111-0014-0000-0000-000000000014', 'Fatima Chowdhury', 'Bangladesh',    'Quail',             '2024-07-31 00:00:00+00'),
  -- Southeast Asia
  ('11111111-0015-0000-0000-000000000015', 'Maria Santos',     'Philippines',   'Broiler Chickens',  '2024-02-09 00:00:00+00'),
  ('11111111-0016-0000-0000-000000000016', 'Budi Santoso',     'Indonesia',     'Catfish',           '2024-04-25 00:00:00+00'),
  ('11111111-0017-0000-0000-000000000017', 'Nguyen Thi Lan',   'Vietnam',       'Pigs',              '2024-06-30 00:00:00+00'),
  ('11111111-0018-0000-0000-000000000018', 'Suporn Thanakit',  'Thailand',      'Layers (Egg Farm)', '2024-09-11 00:00:00+00'),
  -- Europe
  ('11111111-0019-0000-0000-000000000019', 'Emma Fischer',     'Germany',       'Quail',             '2024-01-05 00:00:00+00'),
  ('11111111-0020-0000-0000-000000000020', 'Luca Rossi',       'Italy',         'Goats',             '2024-03-21 00:00:00+00'),
  ('11111111-0021-0000-0000-000000000021', 'Aoife Murphy',     'UK',            'Broiler Chickens',  '2024-06-08 00:00:00+00'),
  -- North America
  ('11111111-0022-0000-0000-000000000022', 'Carlos Mendez',    'Mexico',        'Pigs',              '2024-02-14 00:00:00+00'),
  ('11111111-0023-0000-0000-000000000023', 'Tyler Johnson',    'USA',           'Broiler Chickens',  '2024-05-26 00:00:00+00'),
  ('11111111-0024-0000-0000-000000000024', 'Sophie Tremblay',  'Canada',        'Layers (Egg Farm)', '2024-08-03 00:00:00+00'),
  -- South America
  ('11111111-0025-0000-0000-000000000025', 'Ana Lima',         'Brazil',        'Catfish',           '2024-03-30 00:00:00+00'),
  ('11111111-0026-0000-0000-000000000026', 'Diego Vargas',     'Colombia',      'Goats',             '2024-07-15 00:00:00+00'),
  -- Australia / Oceania
  ('11111111-0027-0000-0000-000000000027', 'Jack O''Brien',    'Australia',     'Broiler Chickens',  '2024-04-17 00:00:00+00'),
  ('11111111-0028-0000-0000-000000000028', 'Aroha Ngata',      'New Zealand',   'Quail',             '2024-09-02 00:00:00+00')
on conflict (id) do nothing;


insert into public.leaderboard_entries
  (id, user_id, farm_type, stock_count, revenue, roi_percentage, location, updated_at)
values
  -- Africa
  ('22222222-0001-0000-0000-000000000001', '11111111-0001-0000-0000-000000000001', 'Broiler Chickens',  500,  8200,  34.5, 'Lagos, Nigeria',           '2025-01-10 00:00:00+00'),
  ('22222222-0002-0000-0000-000000000002', '11111111-0002-0000-0000-000000000002', 'Layers (Egg Farm)', 300,  5400,  27.0, 'Accra, Ghana',             '2025-01-11 00:00:00+00'),
  ('22222222-0003-0000-0000-000000000003', '11111111-0003-0000-0000-000000000003', 'Goats',             50,   4000,  22.3, 'Nairobi, Kenya',           '2025-01-12 00:00:00+00'),
  ('22222222-0004-0000-0000-000000000004', '11111111-0004-0000-0000-000000000004', 'Catfish',           1000, 3100,  18.6, 'Port Harcourt, Nigeria',   '2025-01-13 00:00:00+00'),
  ('22222222-0005-0000-0000-000000000005', '11111111-0005-0000-0000-000000000005', 'Pigs',              30,   3600,  20.1, 'Addis Ababa, Ethiopia',    '2025-01-14 00:00:00+00'),
  ('22222222-0006-0000-0000-000000000006', '11111111-0006-0000-0000-000000000006', 'Quail',             200,  1800,  15.4, 'Johannesburg, S. Africa',  '2025-01-15 00:00:00+00'),
  ('22222222-0007-0000-0000-000000000007', '11111111-0007-0000-0000-000000000007', 'Broiler Chickens',  400,  6500,  31.2, 'Dakar, Senegal',           '2025-01-16 00:00:00+00'),
  ('22222222-0008-0000-0000-000000000008', '11111111-0008-0000-0000-000000000008', 'Layers (Egg Farm)', 250,  4100,  24.8, 'Kampala, Uganda',          '2025-01-17 00:00:00+00'),
  ('22222222-0009-0000-0000-000000000009', '11111111-0009-0000-0000-000000000009', 'Goats',             60,   4800,  26.0, 'Cairo, Egypt',             '2025-01-18 00:00:00+00'),
  ('22222222-0010-0000-0000-000000000010', '11111111-0010-0000-0000-000000000010', 'Broiler Chickens',  450,  7400,  32.7, 'Kigali, Rwanda',           '2025-01-19 00:00:00+00'),
  -- Asia
  ('22222222-0011-0000-0000-000000000011', '11111111-0011-0000-0000-000000000011', 'Layers (Egg Farm)', 350,  6200,  29.4, 'Mumbai, India',            '2025-01-20 00:00:00+00'),
  ('22222222-0012-0000-0000-000000000012', '11111111-0012-0000-0000-000000000012', 'Broiler Chickens',  600,  9800,  38.1, 'Delhi, India',             '2025-01-21 00:00:00+00'),
  ('22222222-0013-0000-0000-000000000013', '11111111-0013-0000-0000-000000000013', 'Pigs',              40,   5200,  28.9, 'Chengdu, China',           '2025-01-22 00:00:00+00'),
  ('22222222-0014-0000-0000-000000000014', '11111111-0014-0000-0000-000000000014', 'Quail',             300,  2400,  17.5, 'Dhaka, Bangladesh',        '2025-01-23 00:00:00+00'),
  -- Southeast Asia
  ('22222222-0015-0000-0000-000000000015', '11111111-0015-0000-0000-000000000015', 'Broiler Chickens',  550,  8900,  36.2, 'Cebu, Philippines',        '2025-01-24 00:00:00+00'),
  ('22222222-0016-0000-0000-000000000016', '11111111-0016-0000-0000-000000000016', 'Catfish',           1200, 3800,  21.7, 'Surabaya, Indonesia',      '2025-01-25 00:00:00+00'),
  ('22222222-0017-0000-0000-000000000017', '11111111-0017-0000-0000-000000000017', 'Pigs',              35,   4600,  25.5, 'Ho Chi Minh, Vietnam',     '2025-01-26 00:00:00+00'),
  ('22222222-0018-0000-0000-000000000018', '11111111-0018-0000-0000-000000000018', 'Layers (Egg Farm)', 280,  4700,  26.3, 'Chiang Mai, Thailand',     '2025-01-27 00:00:00+00'),
  -- Europe
  ('22222222-0019-0000-0000-000000000019', '11111111-0019-0000-0000-000000000019', 'Quail',             180,  1600,  14.2, 'Berlin, Germany',          '2025-01-28 00:00:00+00'),
  ('22222222-0020-0000-0000-000000000020', '11111111-0020-0000-0000-000000000020', 'Goats',             45,   3700,  21.0, 'Milan, Italy',             '2025-01-29 00:00:00+00'),
  ('22222222-0021-0000-0000-000000000021', '11111111-0021-0000-0000-000000000021', 'Broiler Chickens',  480,  7800,  33.6, 'Manchester, UK',           '2025-01-30 00:00:00+00'),
  -- North America
  ('22222222-0022-0000-0000-000000000022', '11111111-0022-0000-0000-000000000022', 'Pigs',              25,   3200,  19.0, 'Guadalajara, Mexico',      '2025-01-31 00:00:00+00'),
  ('22222222-0023-0000-0000-000000000023', '11111111-0023-0000-0000-000000000023', 'Broiler Chickens',  700,  11500, 40.3, 'Texas, USA',               '2025-02-01 00:00:00+00'),
  ('22222222-0024-0000-0000-000000000024', '11111111-0024-0000-0000-000000000024', 'Layers (Egg Farm)', 320,  5600,  28.1, 'Ontario, Canada',          '2025-02-02 00:00:00+00'),
  -- South America
  ('22222222-0025-0000-0000-000000000025', '11111111-0025-0000-0000-000000000025', 'Catfish',           900,  2800,  16.8, 'São Paulo, Brazil',        '2025-02-03 00:00:00+00'),
  ('22222222-0026-0000-0000-000000000026', '11111111-0026-0000-0000-000000000026', 'Goats',             55,   4300,  23.5, 'Medellín, Colombia',       '2025-02-04 00:00:00+00'),
  -- Australia / Oceania
  ('22222222-0027-0000-0000-000000000027', '11111111-0027-0000-0000-000000000027', 'Broiler Chickens',  520,  8500,  35.0, 'Queensland, Australia',    '2025-02-05 00:00:00+00'),
  ('22222222-0028-0000-0000-000000000028', '11111111-0028-0000-0000-000000000028', 'Quail',             220,  2000,  16.0, 'Auckland, New Zealand',    '2025-02-06 00:00:00+00')
on conflict (id) do nothing;