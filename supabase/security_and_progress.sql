-- Run once in the Supabase dashboard: SQL Editor > New query. Safe to run again.
-- Part 1: tighten the profiles table. Part 2: add the quiz_results table for progress sync.

-- ===== Part 1: profiles =====
drop policy if exists "Users can read their own profile" on public.profiles;
drop policy if exists "Users can update their own profile" on public.profiles;
drop policy if exists "Read own profile" on public.profiles;
drop policy if exists "Update own profile" on public.profiles;

create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "Update own profile" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Signed-out visitors get nothing. Signed-in students can read their row and change only their name.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

alter table public.profiles drop constraint if exists profiles_full_name_len;
alter table public.profiles add constraint profiles_full_name_len
  check (full_name is null or char_length(full_name) <= 80);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, created_at)
  values (new.id, new.email, left(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), 80), coalesce(new.created_at, now()))
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Trigger functions must not be callable by app users.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_user_email_change() from public, anon, authenticated;

-- ===== Part 2: quiz_results (progress sync) =====
create table if not exists public.quiz_results (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  client_id   uuid not null,
  subject     text not null,
  topic       text not null,
  score       smallint not null,
  total       smallint not null,
  taken_at    timestamptz not null default now(),
  constraint quiz_results_once_per_user unique (user_id, client_id),
  constraint quiz_results_subject_ok check (subject ~ '^[a-z0-9-]{1,40}$'),
  constraint quiz_results_topic_ok check (topic ~ '^[a-z0-9-]{1,40}$'),
  constraint quiz_results_score_ok check (total between 1 and 100 and score between 0 and total),
  constraint quiz_results_date_ok check (taken_at >= timestamptz '2020-01-01')
);

create index if not exists quiz_results_user_taken_idx on public.quiz_results (user_id, taken_at);

alter table public.quiz_results enable row level security;

drop policy if exists "Read own results" on public.quiz_results;
drop policy if exists "Insert own results" on public.quiz_results;
drop policy if exists "Delete own results" on public.quiz_results;

create policy "Read own results" on public.quiz_results
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Insert own results" on public.quiz_results
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Delete own results" on public.quiz_results
  for delete to authenticated using ((select auth.uid()) = user_id);

-- No anonymous access, and results can never be edited after they are saved.
revoke all on public.quiz_results from anon, authenticated;
grant select, insert, delete on public.quiz_results to authenticated;

-- Stop one account from filling the database.
create or replace function public.limit_quiz_results()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if (select count(*) from public.quiz_results where user_id = new.user_id) >= 5000 then
    raise exception 'Too many saved results';
  end if;
  return new;
end;
$$;

drop trigger if exists limit_quiz_results on public.quiz_results;
create trigger limit_quiz_results before insert on public.quiz_results
  for each row execute function public.limit_quiz_results();
