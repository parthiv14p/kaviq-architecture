-- Lightweight CMS table for portfolio case studies so studios can add built works without code deploys.
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  sort_order integer not null default 100,
  published boolean not null default true,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null check (char_length(title) <= 120),
  type text not null default 'Residential',
  location text not null default 'Studio Commission',
  year text not null default '2026',
  area text not null default '320 m²',
  status text not null default 'Built Work',
  line text not null check (char_length(line) <= 280),
  intro text not null check (char_length(intro) <= 2000),
  concept text not null default '',
  process text not null default '',
  materials jsonb not null default '[]'::jsonb,
  plan_note text not null default '',
  section_note text not null default '',
  alts jsonb not null default '{}'::jsonb,
  images jsonb,
  compare jsonb
);

create index if not exists projects_sort_idx on public.projects (published, sort_order asc, created_at desc);

alter table public.projects enable row level security;

create policy "Public can read published projects"
  on public.projects for select
  to anon, authenticated
  using (published = true);
