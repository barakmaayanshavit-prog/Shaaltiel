-- מדמה את הסביבה של Supabase לבדיקה מקומית
create role anon nologin; create role authenticated nologin; create schema auth; grant usage on schema auth, public to anon, authenticated;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant execute on function auth.uid() to anon, authenticated; create publication supabase_realtime;
alter default privileges in schema public grant all on tables to anon, authenticated;
insert into auth.users values ('00000000-0000-0000-0000-00000000000a','first@example.com'),('00000000-0000-0000-0000-00000000000b','second@example.com'),('00000000-0000-0000-0000-00000000000c','stranger@example.com');
