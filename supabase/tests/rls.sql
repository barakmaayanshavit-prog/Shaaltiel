\set ON_ERROR_STOP on
create function pg_temp.fails(q text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then return; end;
  raise exception 'היה אמור להיכשל: %', q;
end $$;
create function pg_temp.eq(got bigint, want bigint, what text) returns void language plpgsql as $$ begin if got is distinct from want then raise exception '%: % במקום %', what, got, want; end if; end $$;
insert into public.households (id, name_a, name_b) values ('00000000-0000-0000-0000-0000000000ff','א','ב');
select set_config('test.h1', household_id::text, false) from public.members limit 1;

set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-00000000000a',false);
insert into public.documents (household_id, collection, id, data) values (current_setting('test.h1')::uuid,'tasks','t1','{"done":false}');
select set_config('test.uid','00000000-0000-0000-0000-00000000000b',false);
select pg_temp.eq((select count(*) from public.documents),1,'בן הזוג רואה');
update public.documents set data='{"done":true}' where id='t1';
select pg_temp.eq((select count(*) from public.history where data='{"done":false}'),1,'היסטוריה נשמרת');
select pg_temp.fails($$delete from public.history$$);
select pg_temp.fails($$insert into public.members values ('00000000-0000-0000-0000-00000000000c', current_setting('test.h1')::uuid)$$);
select pg_temp.fails($$insert into public.documents (household_id,collection,id,data) values ('00000000-0000-0000-0000-0000000000ff','tasks','x','{}')$$);
select pg_temp.fails($$update public.documents set household_id='00000000-0000-0000-0000-0000000000ff'$$);
select pg_temp.fails($$insert into public.documents (household_id,collection,id,data) values (current_setting('test.h1')::uuid,'other','x','{}')$$);

select set_config('test.uid','00000000-0000-0000-0000-00000000000c',false);
select pg_temp.eq((select count(*) from public.documents)+(select count(*) from public.households)+(select count(*) from public.members)+(select count(*) from public.history),0,'זר לא רואה');
update public.documents set data='{"hacked":true}'; delete from public.documents;
select pg_temp.fails($$insert into public.documents (household_id,collection,id,data) values (current_setting('test.h1')::uuid,'tasks','x','{}')$$);

select pg_temp.eq(public.take_ai()::int,0,'זר לא צורך מכסה');
reset role; update public.households set ai_limit = 2 where id = current_setting('test.h1')::uuid; set role authenticated;
select set_config('test.uid','00000000-0000-0000-0000-00000000000a',false);
select pg_temp.eq((select sum(public.take_ai()::int) from generate_series(1,4)),2,'מכסה נעצרת');
select pg_temp.fails($$update public.households set ai_limit = 999$$); select pg_temp.fails($$select * from private.ai_usage$$);

reset role; set role anon; select pg_temp.fails($$select public.take_ai()$$); select set_config('test.uid','',false);
select pg_temp.fails($$select * from public.documents$$); select pg_temp.fails($$select * from public.households$$); select pg_temp.fails($$select private.my_household()$$);
reset role;
select pg_temp.eq((select count(*) from public.documents where data='{"done":true}'),1,'הנתון לא נפגע');
-- משתמש ניסיון: רואה רק את משק הבית שלו, ורק עד התפוגה
insert into auth.users values ('00000000-0000-0000-0000-00000000000d','trial@example.com');
insert into public.members values ('00000000-0000-0000-0000-00000000000d','00000000-0000-0000-0000-0000000000ff', now() + interval '7 days');
set role authenticated; select set_config('test.uid','00000000-0000-0000-0000-00000000000d',false);
select pg_temp.eq((select count(*) from public.households),1,'ניסיון רואה משק בית אחד');
select pg_temp.eq((select count(*) from public.documents),0,'ניסיון לא רואה נתונים של אחרים');
insert into public.documents (household_id, collection, id, data) values ('00000000-0000-0000-0000-0000000000ff','tasks','d1','{}');
select pg_temp.fails($$update public.members set expires_at = null$$);
-- עדכון ומחיקה של ״הכול״ בחשבון הניסיון לא נוגעים במשק בית אחר
update public.documents set data='{"trial":true}'; delete from public.documents;
select pg_temp.fails($$insert into public.documents (household_id,collection,id,data) values (current_setting('test.h1')::uuid,'tasks','x','{}')$$);
reset role;
select pg_temp.eq((select count(*) from public.documents where household_id = current_setting('test.h1')::uuid and data='{"done":true}'),1,'הנתונים של המשפחה לא השתנו');
set role authenticated;
reset role; update public.members set expires_at = now() - interval '1 minute' where user_id = '00000000-0000-0000-0000-00000000000d'; set role authenticated;
select pg_temp.eq((select count(*) from public.documents)+(select count(*) from public.households)+(select count(*) from public.members),0,'אחרי התפוגה אין גישה');
select pg_temp.fails($$insert into public.documents (household_id,collection,id,data) values ('00000000-0000-0000-0000-0000000000ff','tasks','d2','{}')$$);
reset role;
\echo RLS OK
