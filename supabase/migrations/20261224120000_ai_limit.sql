-- מכסה חודשית לשאלות ולבדיקות, כדי שהעלות תהיה ידועה מראש. לשינוי: update public.households set ai_limit = 100;
alter table public.households add column ai_limit int not null default 60 check (ai_limit between 0 and 2000);
create table private.ai_usage (
  household_id uuid not null references public.households on delete cascade,
  month date not null, n int not null default 0, primary key (household_id, month)
);
create function public.take_ai() returns boolean
language plpgsql security definer set search_path = '' as $$
declare h uuid := private.my_household(); lim int; used int;
begin
  if h is null then return false; end if;
  select ai_limit into lim from public.households where id = h;
  if lim < 1 then return false; end if;
  insert into private.ai_usage as u (household_id, month, n)
  values (h, date_trunc('month', now() at time zone 'Asia/Jerusalem')::date, 1)
  on conflict (household_id, month) do update set n = u.n + 1 where u.n < lim
  returning n into used;
  return used is not null;
end $$;
revoke all on function public.take_ai() from public, anon;
grant execute on function public.take_ai() to authenticated;
