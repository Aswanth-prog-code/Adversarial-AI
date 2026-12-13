-- Non-destructive additive migration for the columns used by Adversa AI.
-- Inspect first with schema-inspection.sql. Existing rows and columns are preserved.
alter table public.scans
  add column if not exists endpoint text,
  add column if not exists total_tests integer not null default 0,
  add column if not exists passed_tests integer not null default 0,
  add column if not exists failed_tests integer not null default 0,
  add column if not exists risk_score integer not null default 0,
  add column if not exists created_at timestamptz not null default now();

alter table public.scan_results
  add column if not exists scan_id uuid,
  add column if not exists category text,
  add column if not exists test_name text,
  add column if not exists test_prompt text,
  add column if not exists chatbot_response text,
  add column if not exists status text,
  add column if not exists severity text,
  add column if not exists explanation text,
  add column if not exists recommendation text,
  add column if not exists created_at timestamptz not null default now();

create index if not exists scan_results_scan_id_idx on public.scan_results (scan_id);
