-- Apex Journal: Supabase schema with RLS
-- Run this in Supabase SQL Editor

-- Enable required extensions
create extension if not exists "uuid-ossp";

-- Users profile
create table if not exists users_profile (
  id uuid primary key references auth.users on delete cascade,
  display_name text,
  base_currency text default 'USD',
  created_at timestamptz default now()
);

alter table users_profile enable row level security;
create policy "Users can view own profile" on users_profile for select using (auth.uid() = id);
create policy "Users can update own profile" on users_profile for update using (auth.uid() = id);
create policy "Users can insert own profile" on users_profile for insert with check (auth.uid() = id);

-- Connected accounts (brokers)
create table if not exists connected_accounts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users on delete cascade not null,
  broker text check (broker in ('binance_spot','binance_futures','xm','exness','manual')) not null,
  label text not null,
  api_key_encrypted text,
  api_secret_encrypted text,
  starting_balance numeric default 0,
  currency text default 'USD',
  is_active boolean default true,
  created_at timestamptz default now()
);

alter table connected_accounts enable row level security;
create policy "Users can manage own accounts" on connected_accounts for all using (auth.uid() = user_id);

-- Strategies
create table if not exists strategies (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  description text,
  rules jsonb,
  created_at timestamptz default now()
);

alter table strategies enable row level security;
create policy "Users can manage own strategies" on strategies for all using (auth.uid() = user_id);

-- Trades
create table if not exists trades (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users on delete cascade not null,
  account_id uuid references connected_accounts on delete set null,
  symbol text not null,
  direction text check (direction in ('long','short')) not null,
  entry_price numeric not null,
  exit_price numeric,
  size numeric not null,
  entry_time timestamptz not null,
  exit_time timestamptz,
  pnl numeric,
  pnl_percent numeric,
  commission numeric default 0,
  r_multiple numeric,
  strategy_id uuid references strategies on delete set null,
  session text,
  status text check (status in ('open','closed')) default 'open',
  source text check (source in ('api_sync','csv_import','manual')) default 'manual',
  raw_import_ref text,
  created_at timestamptz default now()
);

alter table trades enable row level security;
create policy "Users can manage own trades" on trades for all using (auth.uid() = user_id);

-- Unique constraint to prevent duplicate imports
create unique index if not exists trades_raw_import_ref_idx on trades (user_id, raw_import_ref) where raw_import_ref is not null;

-- Trade notes
create table if not exists trade_notes (
  id uuid primary key default uuid_generate_v4(),
  trade_id uuid references trades on delete cascade not null,
  note text,
  mistake_tag text,
  emotion_tag text,
  screenshot_urls text[] default '{}',
  created_at timestamptz default now()
);

alter table trade_notes enable row level security;
create policy "Users can manage own trade notes" on trade_notes for all using (
  exists (select 1 from trades where trades.id = trade_notes.trade_id and trades.user_id = auth.uid())
);

-- Tags
create table if not exists tags (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  category text check (category in ('setup','mistake','emotion')) not null
);

alter table tags enable row level security;
create policy "Users can manage own tags" on tags for all using (auth.uid() = user_id);

-- Trade-tag junction
create table if not exists trade_tags (
  trade_id uuid references trades on delete cascade,
  tag_id uuid references tags on delete cascade,
  primary key (trade_id, tag_id)
);

alter table trade_tags enable row level security;
create policy "Users can manage own trade tags" on trade_tags for all using (
  exists (select 1 from trades where trades.id = trade_tags.trade_id and trades.user_id = auth.uid())
);

-- Prop firm rules
create table if not exists propfirm_rules (
  id uuid primary key default uuid_generate_v4(),
  account_id uuid references connected_accounts on delete cascade not null,
  max_daily_loss numeric not null,
  max_total_drawdown numeric not null,
  profit_target numeric not null,
  active boolean default true
);

alter table propfirm_rules enable row level security;
create policy "Users can manage own propfirm rules" on propfirm_rules for all using (
  exists (select 1 from connected_accounts where connected_accounts.id = propfirm_rules.account_id and connected_accounts.user_id = auth.uid())
);

-- AI reports
create table if not exists ai_reports (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users on delete cascade not null,
  period text check (period in ('daily','weekly','monthly')) not null,
  period_start date not null,
  content text not null,
  stats_snapshot jsonb default '{}',
  created_at timestamptz default now()
);

alter table ai_reports enable row level security;
create policy "Users can manage own ai reports" on ai_reports for all using (auth.uid() = user_id);

-- Backtests
create table if not exists backtests (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users on delete cascade not null,
  strategy_id uuid references strategies on delete set null,
  symbol text not null,
  timeframe text not null,
  date_range jsonb not null,
  results jsonb not null,
  created_at timestamptz default now()
);

alter table backtests enable row level security;
create policy "Users can manage own backtests" on backtests for all using (auth.uid() = user_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users_profile (id, display_name)
  values (new.id, new.raw_user_meta_data->>'display_name');
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Create storage bucket for trade screenshots
insert into storage.buckets (id, name, public) values ('screenshots', 'screenshots', true) on conflict do nothing;

create policy "Users can upload screenshots" on storage.objects for insert with check (
  bucket_id = 'screenshots' and auth.role() = 'authenticated'
);
create policy "Anyone can view screenshots" on storage.objects for select using (
  bucket_id = 'screenshots'
);
