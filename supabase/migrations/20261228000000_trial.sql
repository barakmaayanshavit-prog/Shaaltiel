-- גישה זמנית: חבר עם תאריך תפוגה מאבד כל גישה כשהוא עובר. null = קבוע.
alter table public.members add column expires_at timestamptz;
create or replace function private.my_household() returns uuid
language sql stable security definer set search_path = '' as
$$ select household_id from public.members where user_id = (select auth.uid()) and (expires_at is null or expires_at > now()) $$;
alter policy own on public.members using (user_id = (select auth.uid()) and (expires_at is null or expires_at > now()));
