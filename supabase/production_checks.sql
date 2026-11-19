-- Run in the Supabase SQL Editor before launch. Each block says what a healthy result looks like.

-- 1. Give a profile row to anyone who signed up before the sign-up trigger existed (safe to run again).
insert into public.profiles (id, email, full_name, created_at)
select u.id, u.email, left(nullif(btrim(u.raw_user_meta_data ->> 'full_name'), ''), 80), u.created_at
from auth.users u
on conflict (id) do nothing;

-- 2. Both numbers must be equal.
select (select count(*) from auth.users) as auth_users, (select count(*) from public.profiles) as profiles;

-- 3. Row Level Security must be on (rowsecurity = true on all three rows).
select tablename, rowsecurity from pg_tables
where schemaname = 'public' and tablename in ('profiles', 'quiz_results', 'admins');

-- 4. Policies. Expect profiles: select + update, quiz_results: select + insert + delete, admins: none.
select tablename, policyname, cmd, roles from pg_policies where schemaname = 'public' order by 1, 2;

-- 5. Table access. Expect anon_any = false on every row.
-- profiles: auth_select only. quiz_results: auth_select, auth_insert, auth_delete. admins: all false.
select t as table_name,
  has_table_privilege('anon', 'public.' || t, 'select,insert,update,delete') as anon_any,
  has_table_privilege('authenticated', 'public.' || t, 'select') as auth_select,
  has_table_privilege('authenticated', 'public.' || t, 'insert') as auth_insert,
  has_table_privilege('authenticated', 'public.' || t, 'update') as auth_update,
  has_table_privilege('authenticated', 'public.' || t, 'delete') as auth_delete
from unnest(array['profiles', 'quiz_results', 'admins']) as t;

-- 6. Students may edit only their name. Expect exactly one row: profiles / full_name.
select table_name, column_name from information_schema.column_privileges
where table_schema = 'public' and table_name = 'profiles' and grantee = 'authenticated' and privilege_type = 'UPDATE';

-- 7. Function access. Expect anon = false everywhere; authenticated = true only for is_admin and admin_user_stats.
select f as function_name, has_function_privilege('anon', f, 'execute') as anon, has_function_privilege('authenticated', f, 'execute') as authenticated
from unnest(array['public.is_admin()', 'public.admin_user_stats()', 'public.handle_new_user()', 'public.handle_user_email_change()']) as f;

-- 8. You are the admin. Expect one row with your email.
select u.email from public.admins a join auth.users u on u.id = a.user_id;
