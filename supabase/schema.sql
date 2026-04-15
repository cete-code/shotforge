-- ShotForge · Supabase schema v1
-- Run once via SQL Editor at https://supabase.com/dashboard/project/qawsvqciqairmzukxxgf/sql

-- ============ 1. user_profile ============
-- 每个注册用户一条记录，存免费额度 + 订阅等级
create table if not exists public.user_profile (
  user_id uuid primary key references auth.users(id) on delete cascade,
  phone text unique,
  nickname text,
  tier text not null default 'free',        -- free / single / monthly / yearly / creator
  tier_expires_at timestamptz,
  free_quota_remaining int not null default 3,   -- new users get 3 free generations
  paid_quota_remaining int not null default 0,   -- bought via 单次 / 月卡
  total_generations int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_profile enable row level security;

-- users can read own profile
create policy "users read own profile"
  on public.user_profile for select
  using (auth.uid() = user_id);

-- server-side (service_role) writes only; no client writes
-- (no INSERT/UPDATE policy for anon/authenticated → only service_role can modify)

-- auto-create profile on user sign up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.user_profile (user_id, phone, nickname)
  values (
    new.id,
    new.phone,
    coalesce(new.raw_user_meta_data->>'nickname', '用户' || substr(new.id::text, 1, 6))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ============ 2. generation_history ============
create table if not exists public.generation_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  input_text text not null,
  input_chars int not null,
  storyboard text,
  model text default 'qwen-max-latest',
  tokens_used int,
  cost_cents int,                  -- 以分为单位记录成本，方便核算毛利
  status text default 'success',   -- success / error
  error_message text,
  created_at timestamptz not null default now()
);

alter table public.generation_history enable row level security;

create policy "users read own history"
  on public.generation_history for select
  using (auth.uid() = user_id);

create index if not exists idx_history_user_created
  on public.generation_history(user_id, created_at desc);


-- ============ 3. orders ============
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  order_no text unique not null,               -- business-friendly order id
  product text not null,                       -- single / monthly / yearly / creator
  amount_cents int not null,
  status text not null default 'pending',      -- pending / paid / refunded / failed
  payment_channel text,                         -- afdian / stripe / wechat
  payment_ref text,                             -- 3rd-party ref id
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.orders enable row level security;

create policy "users read own orders"
  on public.orders for select
  using (auth.uid() = user_id);

create index if not exists idx_orders_user
  on public.orders(user_id, created_at desc);


-- ============ 4. daily_stats (aggregate view) ============
create or replace view public.daily_stats as
select
  date_trunc('day', created_at)::date as day,
  count(*) as gen_count,
  sum(input_chars) as total_input_chars,
  sum(cost_cents) as total_cost_cents
from public.generation_history
where status = 'success'
group by day
order by day desc;
