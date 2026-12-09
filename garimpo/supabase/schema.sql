-- =====================================================================
-- Garimpo — esquema do banco (Supabase / Postgres)
-- Cole tudo no SQL Editor do Supabase e clique em Run. Pode rodar de novo
-- sem perder dados.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Perfis ----------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  plan text not null default 'beta' check (plan in ('beta', 'free', 'pro', 'founder')),
  interested_plan text,
  interested_at timestamptz,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (new.id, new.email,
          coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
          new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------- Imóveis (visíveis aos assinantes, SEM a fonte) ----------
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  property_type text not null,
  uf char(2) not null,
  city text not null,
  neighborhood text,
  address text,
  price numeric not null,
  appraisal numeric,
  discount_pct numeric,
  area_private numeric,
  area_total numeric,
  area_land numeric,
  bedrooms int,
  parking int,
  description text,
  sale_mode text not null default 'outro',
  accepts_financing boolean not null default false,
  accepts_fgts boolean not null default false,
  price_per_m2 numeric,
  market_ppm2 numeric,
  score int not null default 0,
  status text not null default 'active' check (status in ('active', 'removed', 'hidden')),
  featured boolean not null default false,
  previous_price numeric,
  price_changed_at timestamptz,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists listings_active_score on public.listings (status, score desc);
create index if not exists listings_uf_city on public.listings (uf, city);
create index if not exists listings_first_seen on public.listings (first_seen_at desc);

-- ---------- Fonte original (SOMENTE administrador) ---------------------
create table if not exists public.listing_sources (
  listing_id uuid primary key references public.listings on delete cascade,
  source text not null,
  external_id text not null,
  url text,
  raw jsonb,
  unique (source, external_id)
);

create table if not exists public.price_history (
  id bigserial primary key,
  listing_id uuid not null references public.listings on delete cascade,
  price numeric not null,
  appraisal numeric,
  recorded_at timestamptz not null default now()
);
create index if not exists price_history_listing on public.price_history (listing_id, recorded_at);

create table if not exists public.market_stats (
  key text primary key,
  uf char(2) not null,
  city text,
  property_type text not null,
  median_ppm2 numeric not null,
  sample int not null,
  updated_at timestamptz not null default now()
);

-- ---------- Dados de cada usuário ------------------------------------
create table if not exists public.favorites (
  user_id uuid not null references auth.users on delete cascade,
  listing_id uuid not null references public.listings on delete cascade,
  stage text not null default 'radar',
  notes text,
  target_bid numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  filters jsonb not null default '{}',
  alert_email boolean not null default true,
  last_notified_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- Métricas de validação e operação --------------------------
create table if not exists public.events (
  id bigserial primary key,
  user_id uuid references auth.users on delete set null,
  type text not null,
  listing_id uuid references public.listings on delete set null,
  meta jsonb,
  created_at timestamptz not null default now()
);
create index if not exists events_type_date on public.events (type, created_at desc);

create table if not exists public.scrape_runs (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  status text not null default 'running',
  stats jsonb,
  error text,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

-- ---------- Segurança (RLS) ------------------------------------------
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.listing_sources enable row level security;
alter table public.price_history enable row level security;
alter table public.market_stats enable row level security;
alter table public.favorites enable row level security;
alter table public.saved_searches enable row level security;
alter table public.events enable row level security;
alter table public.scrape_runs enable row level security;

drop policy if exists "perfil próprio" on public.profiles;
create policy "perfil próprio" on public.profiles for select using (id = auth.uid() or public.is_admin());
drop policy if exists "atualiza perfil próprio" on public.profiles;
create policy "atualiza perfil próprio" on public.profiles for update using (id = auth.uid());
-- o usuário não pode se promover a admin nem trocar o próprio plano
revoke update on public.profiles from authenticated;
grant update (full_name, interested_plan, interested_at, last_seen_at) on public.profiles to authenticated;

drop policy if exists "imóveis para logados" on public.listings;
create policy "imóveis para logados" on public.listings for select to authenticated
  using (status = 'active' or public.is_admin());
drop policy if exists "admin edita imóveis" on public.listings;
create policy "admin edita imóveis" on public.listings for update to authenticated using (public.is_admin());

drop policy if exists "fonte só admin" on public.listing_sources;
create policy "fonte só admin" on public.listing_sources for select to authenticated using (public.is_admin());

drop policy if exists "histórico para logados" on public.price_history;
create policy "histórico para logados" on public.price_history for select to authenticated using (true);

drop policy if exists "mercado para logados" on public.market_stats;
create policy "mercado para logados" on public.market_stats for select to authenticated using (true);

drop policy if exists "favoritos próprios" on public.favorites;
create policy "favoritos próprios" on public.favorites for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "radares próprios" on public.saved_searches;
create policy "radares próprios" on public.saved_searches for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "registra eventos próprios" on public.events;
create policy "registra eventos próprios" on public.events for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "admin lê eventos" on public.events;
create policy "admin lê eventos" on public.events for select to authenticated using (public.is_admin());

drop policy if exists "admin lê coletas" on public.scrape_runs;
create policy "admin lê coletas" on public.scrape_runs for select to authenticated using (public.is_admin());

-- ---------- Números públicos da página inicial -----------------------
create or replace function public.public_stats() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'active', count(*),
    'avg_discount', round(avg(discount_pct)::numeric, 1),
    'top_discount', max(discount_pct),
    'savings', coalesce(sum(greatest(appraisal - price, 0)), 0),
    'cities', count(distinct uf || city),
    'new_week', count(*) filter (where first_seen_at > now() - interval '7 days'),
    'last_update', (select max(finished_at) from scrape_runs where status in ('success', 'partial'))
  ) from listings where status = 'active';
$$;
grant execute on function public.public_stats() to anon, authenticated;

-- Amostra anônima para a vitrine da página inicial (sem endereço, sem fonte)
create or replace function public.public_teasers() returns table (
  property_type text, uf char(2), city text, price numeric, appraisal numeric, discount_pct numeric, score int
)
language sql stable security definer set search_path = public as $$
  select property_type, uf, city, price, appraisal, discount_pct, score
  from listings where status = 'active' order by score desc limit 6;
$$;
grant execute on function public.public_teasers() to anon, authenticated;

-- Resumo por estado para o mapa
create or replace function public.uf_summary() returns table (uf char(2), total bigint, avg_discount numeric, best_score int, new_week bigint)
language sql stable security definer set search_path = public as $$
  select uf, count(*), round(avg(discount_pct)::numeric, 1), max(score),
         count(*) filter (where first_seen_at > now() - interval '7 days')
  from listings where status = 'active' group by uf;
$$;
revoke execute on function public.uf_summary() from public, anon;
grant execute on function public.uf_summary() to authenticated;

-- =====================================================================
-- Depois de criar sua conta no site, torne-se administrador:
--   update public.profiles set role = 'admin' where email = 'SEU@EMAIL.com';
-- =====================================================================
