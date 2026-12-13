-- Additive Adversa Think schema. Existing Shield tables and records are untouched.
create table if not exists public.ideas (
  id uuid primary key default gen_random_uuid(),
  idea text not null check (length(btrim(idea)) between 1 and 4000),
  category text not null default 'General' check (length(btrim(category)) between 1 and 80),
  context text not null default '' check (length(context) <= 6000),
  overall_score integer not null check (overall_score between 0 and 100),
  verdict text not null check (length(btrim(verdict)) > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.idea_arguments (
  id uuid primary key default gen_random_uuid(),
  idea_id uuid not null references public.ideas(id) on delete cascade,
  role text not null check (role in ('creator', 'challenger', 'judge')),
  content text not null check (length(btrim(content)) > 0),
  created_at timestamptz not null default now(),
  unique (idea_id, role)
);

create index if not exists ideas_created_at_idx on public.ideas (created_at desc);
create index if not exists idea_arguments_idea_id_idx on public.idea_arguments (idea_id);
create index if not exists idea_arguments_role_idx on public.idea_arguments (role);

alter table public.ideas enable row level security;
alter table public.idea_arguments enable row level security;

-- Intentionally no anon/authenticated policies: access is backend-only via the
-- existing server-side Supabase secret key, which bypasses RLS.
