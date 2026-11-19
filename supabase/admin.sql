-- Run in the Supabase dashboard: SQL Editor > New query. Safe to run again.
-- Run supabase/schema.sql and supabase/security_and_progress.sql first.

-- ===== Step 1: the admin list and two admin-only functions =====
create table if not exists public.admins (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);

alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;
-- No policies on purpose: nobody can read or change this table through the API.

-- Lets a signed-in person ask "am I an admin?" and nothing more.
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;

-- One row per registered user, with quiz totals. Refuses everyone who is not an admin.
create or replace function public.admin_user_stats()
returns table (id uuid, email text, full_name text, created_at timestamptz, quizzes_completed bigint, average_score numeric)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.admins a where a.user_id = (select auth.uid())) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  return query
    select p.id, p.email, p.full_name, p.created_at,
           count(q.id) as quizzes_completed,
           round(avg(q.score::numeric / q.total * 100), 1) as average_score
    from public.profiles p
    left join public.quiz_results q on q.user_id = p.id
    group by p.id
    order by p.created_at desc;
end;
$$;

revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.admin_user_stats() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_user_stats() to authenticated;

-- ===== Step 2: make your own account the admin =====
-- First sign up on the live site with your admin email. Then check this row is really your account
-- (the created_at time should match when you signed up):
--   select id, email, created_at from auth.users where email = 'saymon.gebresslasie@gmail.com';
-- Then run this:
insert into public.admins (user_id)
select id from auth.users where email = 'saymon.gebresslasie@gmail.com'
on conflict do nothing;
