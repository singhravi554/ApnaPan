-- Run this once in the Supabase SQL editor.
-- Each signed-in user can only read and write their own rows.

create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  relation text not null check (relation in ('family', 'friend', 'partner', 'relative', 'other')),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.promises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  person_id uuid not null references public.people (id) on delete cascade,
  title text not null,
  due_on date,
  due_time text,
  status text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  person_id uuid not null references public.people (id) on delete cascade,
  promise_id uuid references public.promises (id) on delete cascade,
  title text not null,
  kind text not null check (kind in ('call', 'visit', 'message', 'occasion')),
  remind_on date not null,
  remind_time text,
  status text not null default 'pending' check (status in ('pending', 'done')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

-- Safe migrations for existing projects created before time slots were added:
alter table public.promises add column if not exists due_time text;
alter table public.reminders add column if not exists remind_time text;

create index if not exists people_user_idx on public.people (user_id);
create index if not exists promises_user_idx on public.promises (user_id, status, due_on);
create index if not exists reminders_user_idx on public.reminders (user_id, status, remind_on);

alter table public.people enable row level security;
alter table public.promises enable row level security;
alter table public.reminders enable row level security;

create policy "people_own" on public.people
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "promises_own" on public.promises
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "reminders_own" on public.reminders
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on public.people to authenticated;
grant select, insert, update, delete on public.promises to authenticated;
grant select, insert, update, delete on public.reminders to authenticated;
