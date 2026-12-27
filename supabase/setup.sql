-- מריצים פעם אחת ב-SQL Editor, אחרי יצירת שני המשתמשים ב-Authentication.
-- מחליפים את ארבעת הערכים. לא שומרים את הקובץ המלא ב-GitHub.
do $$
declare
  name_a text := 'שם בעלת העסק';
  name_b text := 'שם בן הזוג';
  mail_a text := 'first@example.com';
  mail_b text := 'second@example.com';
  h uuid; n int;
begin
  if exists (select 1 from public.members) then raise exception 'כבר הוגדרו משתמשים'; end if;
  insert into public.households (name_a, name_b) values (name_a, name_b) returning id into h;
  insert into public.members (user_id, household_id) select id, h from auth.users where email in (lower(mail_a), lower(mail_b));
  get diagnostics n = row_count;
  if n <> 2 then raise exception 'נמצאו % משתמשים במקום 2. לבדוק את כתובות האימייל', n; end if;
end $$;
