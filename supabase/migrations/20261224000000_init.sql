-- מאגר אחד למשק בית. גישה רק לחברים בו, דרך RLS.
create schema if not exists private;
revoke all on schema private from public;

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name_a text not null check (length(name_a) between 1 and 40), -- בעל/ת העסק
  name_b text not null check (length(name_b) between 1 and 40)  -- בן/בת הזוג
);
create table public.members (
  user_id uuid primary key references auth.users on delete cascade,
  household_id uuid not null references public.households on delete cascade
);
create table public.documents (
  household_id uuid not null references public.households on delete cascade,
  collection text not null check (collection in ('entries','years','tasks','biz','drafts')),
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,64}$'),
  data jsonb not null check (jsonb_typeof(data) = 'object' and length(data::text) < 20000),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  primary key (household_id, collection, id)
);
-- כל גרסה קודמת נשמרת. אין הרשאה לשנות או למחוק היסטוריה מהאתר.
create table public.history (
  n bigint generated always as identity primary key,
  household_id uuid not null, collection text not null, id text not null,
  data jsonb not null, action text not null, at timestamptz not null default now(), by_user uuid
);
create index on public.history (household_id, collection, id);

create function private.my_household() returns uuid
language sql stable security definer set search_path = '' as
$$ select household_id from public.members where user_id = (select auth.uid()) $$;

create function private.stamp() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op in ('UPDATE','DELETE') and exists (select 1 from public.households where id = old.household_id) then
    insert into public.history (household_id, collection, id, data, action, by_user)
    values (old.household_id, old.collection, old.id, old.data, lower(tg_op), auth.uid());
  end if;
  if tg_op = 'DELETE' then return old; end if;
  new.updated_at := now(); new.updated_by := auth.uid();
  return new;
end $$;
create trigger stamp before insert or update or delete on public.documents
for each row execute function private.stamp();

alter table public.households enable row level security;
alter table public.members enable row level security;
alter table public.documents enable row level security;
alter table public.history enable row level security;

revoke all on public.households, public.members, public.documents, public.history from anon, authenticated;
grant usage on schema private to authenticated;
revoke all on all functions in schema private from public;
grant execute on function private.my_household() to authenticated;
grant select on public.households, public.members, public.history to authenticated;
grant select, insert, update, delete on public.documents to authenticated;

create policy own on public.households for select to authenticated using (id = (select private.my_household()));
create policy own on public.members for select to authenticated using (user_id = (select auth.uid()));
create policy own on public.history for select to authenticated using (household_id = (select private.my_household()));
create policy own on public.documents for all to authenticated
  using (household_id = (select private.my_household()))
  with check (household_id = (select private.my_household()));

alter publication supabase_realtime add table public.documents;
