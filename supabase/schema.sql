-- The Web Studio by Samuel Robert — Supabase Database Schema & Security Policies
-- Paste and run this once in your Supabase project: SQL Editor -> New query -> Run.

-- 1. Admin allowlist (only users listed here can edit the studio or view private items)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

drop policy if exists "Admins can read own membership" on public.admin_users;
create policy "Admins can read own membership"
  on public.admin_users
  for select
  to authenticated
  using (user_id = auth.uid());

create or replace function public.is_studio_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

-- 2. Studio & Admin Profile (singleton row: id = 'main')
create table if not exists public.studio_profile (
  id text primary key check (id = 'main'),
  wordmark text not null default 'Samuel Studios' check (char_length(wordmark) <= 80),
  full_name text not null default 'Samuel Robert' check (char_length(full_name) <= 80),
  headline text not null default 'Designed with intent. Built to perform.' check (char_length(headline) <= 160),
  tagline text not null default 'The Web Studio by Samuel Robert' check (char_length(tagline) <= 160),
  intro_note text not null default 'Websites for businesses that need one' check (char_length(intro_note) <= 160),
  hero_description text not null default '' check (char_length(hero_description) <= 1000),
  bio text not null default '' check (char_length(bio) <= 2000),
  location text not null default '' check (char_length(location) <= 120),
  founded_year text not null default '2026' check (char_length(founded_year) <= 16),
  websites_display_count text not null default '' check (char_length(websites_display_count) <= 24),
  industries_served_count text not null default '' check (char_length(industries_served_count) <= 24),
  socials jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.studio_profile enable row level security;

drop policy if exists "Public can read studio profile" on public.studio_profile;
create policy "Public can read studio profile"
  on public.studio_profile
  for select
  to anon, authenticated
  using (id = 'main');

drop policy if exists "Admins can insert studio profile" on public.studio_profile;
create policy "Admins can insert studio profile"
  on public.studio_profile
  for insert
  to authenticated
  with check (id = 'main' and public.is_studio_admin());

drop policy if exists "Admins can update studio profile" on public.studio_profile;
create policy "Admins can update studio profile"
  on public.studio_profile
  for update
  to authenticated
  using (id = 'main' and public.is_studio_admin())
  with check (id = 'main' and public.is_studio_admin());

-- 3. Hosted Websites showcase
create table if not exists public.hosted_sites (
  id text primary key,
  title text not null check (char_length(title) between 1 and 160),
  slug text not null check (char_length(slug) <= 160),
  category text not null check (category in ('Product', 'Editorial', 'E-Commerce', 'Architecture', 'Interactive')),
  year text not null check (char_length(year) <= 16),
  client text not null default '' check (char_length(client) <= 160),
  summary text not null default '' check (char_length(summary) <= 1200),
  role text not null default '' check (char_length(role) <= 160),
  stack text not null default 'Live Website' check (char_length(stack) <= 160),
  accent_color text not null default '#1b4aa8' check (char_length(accent_color) <= 32),
  palette jsonb not null default '[]'::jsonb,
  hosting_mode text not null default 'url' check (hosting_mode in ('html', 'url')),
  html_content text,
  external_url text,
  featured boolean not null default false,
  is_private boolean not null default false,
  appearance jsonb,
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint,
  updated_at timestamptz not null default now()
);

alter table public.hosted_sites enable row level security;

drop policy if exists "Public can read public hosted sites" on public.hosted_sites;
create policy "Public can read public hosted sites"
  on public.hosted_sites
  for select
  to anon, authenticated
  using (is_private = false or public.is_studio_admin());

drop policy if exists "Admins can insert hosted sites" on public.hosted_sites;
create policy "Admins can insert hosted sites"
  on public.hosted_sites
  for insert
  to authenticated
  with check (public.is_studio_admin());

drop policy if exists "Admins can update hosted sites" on public.hosted_sites;
create policy "Admins can update hosted sites"
  on public.hosted_sites
  for update
  to authenticated
  using (public.is_studio_admin())
  with check (public.is_studio_admin());

drop policy if exists "Admins can delete hosted sites" on public.hosted_sites;
create policy "Admins can delete hosted sites"
  on public.hosted_sites
  for delete
  to authenticated
  using (public.is_studio_admin());

-- 4. Client Reviews
create table if not exists public.client_reviews (
  id text primary key,
  client_name text not null check (char_length(client_name) between 1 and 120),
  business text not null default '' check (char_length(business) <= 160),
  quote text not null check (char_length(quote) between 1 and 1500),
  rating integer not null default 5 check (rating between 1 and 5),
  year text not null default '2026' check (char_length(year) <= 16),
  hidden boolean not null default false,
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint,
  updated_at timestamptz not null default now()
);

alter table public.client_reviews enable row level security;

drop policy if exists "Public can read visible reviews" on public.client_reviews;
create policy "Public can read visible reviews"
  on public.client_reviews
  for select
  to anon, authenticated
  using (hidden = false or public.is_studio_admin());

drop policy if exists "Admins can insert reviews" on public.client_reviews;
create policy "Admins can insert reviews"
  on public.client_reviews
  for insert
  to authenticated
  with check (public.is_studio_admin());

drop policy if exists "Admins can update reviews" on public.client_reviews;
create policy "Admins can update reviews"
  on public.client_reviews
  for update
  to authenticated
  using (public.is_studio_admin())
  with check (public.is_studio_admin());

drop policy if exists "Admins can delete reviews" on public.client_reviews;
create policy "Admins can delete reviews"
  on public.client_reviews
  for delete
  to authenticated
  using (public.is_studio_admin());

-- 5. Seed the initial studio profile row once
insert into public.studio_profile (
  id,
  wordmark,
  full_name,
  headline,
  tagline,
  intro_note,
  hero_description,
  bio,
  location,
  founded_year,
  websites_display_count,
  industries_served_count,
  socials
)
values (
  'main',
  'Samuel Studios',
  'Samuel Robert',
  'Designed with intent. Built to perform.',
  'The Web Studio by Samuel Robert',
  'Websites for businesses that need one',
  'Websites designed for businesses that need one — sharp layouts, fast loading, and ready to preview across desktop, tablet, and mobile screens.',
  'Samuel Studios designs and builds websites for businesses that need one: sites that look sharp, load fast, and do their job from day one.',
  '',
  '2026',
  '',
  '',
  '[
    {"id":"instagram","platform":"Instagram","handle":"","url":""},
    {"id":"facebook","platform":"Facebook","handle":"","url":""},
    {"id":"email","platform":"Email","handle":"","url":""},
    {"id":"github","platform":"GitHub","handle":"","url":""}
  ]'::jsonb
)
on conflict (id) do nothing;

-- 6. Enable Realtime updates so admin profile edits appear live for visitors
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.studio_profile;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.hosted_sites;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.client_reviews;
    exception when duplicate_object then null;
    end;
  end if;
end $$;

-- 7. AFTER creating your user in Supabase Dashboard -> Authentication -> Users,
--    replace the email below and run this once to grant yourself Admin access:
--
-- insert into public.admin_users (user_id, email)
-- select id, email
-- from auth.users
-- where email = 'you@example.com'
-- on conflict (user_id) do update set email = excluded.email;
