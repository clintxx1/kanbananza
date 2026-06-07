-- Kanban Todo App — initial schema
--
-- Single-user v1 (no auth). RLS is ENABLED with NO policies, so the anon/auth
-- roles are denied all access. Every read/write goes through the Next.js Route
-- Handlers using the service_role key, which bypasses RLS.

-- Columns (kanban lists) ----------------------------------------------------
create table if not exists public.columns (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  position   double precision not null,
  created_at timestamptz not null default now()
);

-- Tasks (cards) -------------------------------------------------------------
create table if not exists public.tasks (
  id          uuid primary key default gen_random_uuid(),
  column_id   uuid not null references public.columns(id) on delete cascade,
  title       text not null,
  description text,
  position    double precision not null,
  -- time tracking
  time_spent_seconds integer not null default 0 check (time_spent_seconds >= 0),
  timer_started_at   timestamptz,            -- non-null => timer running
  -- reminder
  reminder_at        timestamptz,
  reminder_notified  boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists tasks_column_position_idx on public.tasks (column_id, position);
create index if not exists columns_position_idx on public.columns (position);

-- Auto-maintain tasks.updated_at -------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists tasks_set_updated_at on public.tasks;
create trigger tasks_set_updated_at
  before update on public.tasks
  for each row
  execute function public.set_updated_at();

-- Lock down direct client access (service_role bypasses RLS) -----------------
alter table public.columns enable row level security;
alter table public.tasks   enable row level security;
