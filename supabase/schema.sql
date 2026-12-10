-- Run this once in the Supabase SQL Editor for the D&L project.
create table if not exists public.gymduo_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.gymduo_state enable row level security;

grant select, insert, update on public.gymduo_state to authenticated;

drop policy if exists "Users can read their own D&L data" on public.gymduo_state;
create policy "Users can read their own D&L data"
  on public.gymduo_state for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own D&L data" on public.gymduo_state;
create policy "Users can create their own D&L data"
  on public.gymduo_state for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own D&L data" on public.gymduo_state;
create policy "Users can update their own D&L data"
  on public.gymduo_state for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
