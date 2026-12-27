# שאלתיאל - סוכן חשבונות ומס

אתר עצמאי: החזרי מס, וניהול עוסק מורשה. האתר ב-GitHub Pages, הנתונים וההרשאות ב-Supabase. החישובים, הכללים וההנחיות נמצאים כאן במאגר.

זה כלי עזר. הוא לא מגיש דוחות ולא מחליף יועץ מס.

## התקנה, פעם אחת

**1. Supabase**
1. פותחים פרויקט חדש באזור אירופה.
2. ב-Authentication מכבים הרשמה חופשית (Allow new users to sign up).
3. ב-Authentication > Users יוצרים שני משתמשים עם אימייל וסיסמה ארוכה, ומסמנים Auto Confirm.
4. במחשב, מתוך תיקיית הפרויקט:
   ```
   npx supabase login
   npx supabase link --project-ref המזהה-של-הפרויקט
   npx supabase db push
   ```
5. ב-SQL Editor מדביקים את `supabase/setup.sql`, מחליפים שמות ואימיילים, ומריצים. לא שומרים את הגרסה המלאה ב-GitHub.

**2. GitHub**
1. יוצרים מאגר ריק ומעלים:
   ```
   git remote add origin https://github.com/USER/REPO.git
   git push -u origin main
   ```
2. Settings > Pages > Source: GitHub Actions.
3. Settings > Secrets and variables > Actions > **Variables**:
   - `SUPABASE_URL`, למשל `https://abc.supabase.co`
   - `SUPABASE_PUBLISHABLE_KEY`, המפתח שמתחיל ב-`sb_publishable_`. לעולם לא secret או service_role. הבנייה חוסמת מפתח כזה.
4. Actions > "בדיקה ופרסום" > Run workflow.

GitHub Pages ממאגר פרטי דורש מנוי GitHub בתשלום. בחינם המאגר צריך להיות ציבורי. אין בו שמות, נתונים או מפתחות סודיים, וכך צריך להישאר.

**3. שאלות ובדיקת מסמכים (לא חובה)**

צריך מפתח Claude API. השימוש בתשלום נפרד ממנוי Claude, ואין שכבה חינמית. קונים קרדיט מראש, מינימום 5 דולר, ומשאירים טעינה אוטומטית כבויה. האתר עוצר אחרי 60 שאלות ובדיקות בחודש למשק בית. לשינוי, ב-SQL Editor: `update public.households set ai_limit = 100;`. בלי מפתח, כל השאר עובד.
```
npx supabase secrets set ANTHROPIC_API_KEY=... ALLOWED_ORIGIN=https://USER.github.io
npx supabase functions deploy ask
```
אפשר להחליף מודל עם `ANTHROPIC_MODEL`. בלי מפתח, כל השאר עובד וגם שמירת תגובות.

## מה חשוב לדעת
- **גיבוי:** בתוכנית החינמית של Supabase אין גיבוי אוטומטי, והפרויקט מושהה אחרי כשבוע בלי שימוש. מחדשים אותו מלוח הבקרה. לשימוש אמיתי עדיף מנוי בתשלום, או "הורדת גיבוי" בתחתית האתר בכל סגירת תקופה. הקובץ מכיל נתונים כספיים.
- **הרשאות:** רק חברי משק הבית רואים נתונים (RLS). כל שינוי ומחיקה נשמרים בטבלת `history`.
- **קבצים:** מסמך שמעלים לבדיקה נשלח ל-Claude ולא נשמר ב-Supabase.

## בדיקה חודשית וגרסה חדשה
ב-3 בכל חודש נפתח Issue עם מה שצריך לבדוק. הוא לא בודק באינטרנט ולא משנה כללים. במאגר ציבורי GitHub מכבה תזמון אחרי 60 יום בלי פעילות, ואז מפעילים מחדש ב-Actions.

כשיש שינוי:
1. מעדכנים את `rules/rates.json` (כולל `checked`) ואת קובצי ההנחיות ב-`rules/`.
2. שינוי בחישוב עצמו: `web/engine.js`, עם בדיקה חדשה ב-`tests/`.
3. `npm run build`, ואז `npm test`.
4. מעלים `version` ב-`package.json`, מוסיפים שורה ל-`CHANGELOG.md`, ופותחים Pull Request.
5. אחרי המיזוג האתר מתעדכן. אם השתנה `rules/`, מריצים שוב `npx supabase functions deploy ask`.

## מבנה
| תיקייה | תוכן |
|---|---|
| `rules/` | המקור היחיד לשיעורים, תקרות והנחיות |
| `web/` | האתר. `engine.js` חישוב, `guide.js` תוכן השלבים, `flow.js` מסך השלבים, `plan.js` סדר, זמנים ודף ״התמונה המלאה״, `actions.js` המשימות, `decide.js` שאלות והמלצות, `messages.js` נוסחים מוכנים, `doc.js` תצוגת החשבונית, `terms.js` מילון המונחים, `platform.js` חיבור ל-Supabase |
| `supabase/` | מסד הנתונים, ההרשאות ופונקציית השאלות |
| `tests/` | בדיקות חישוב ושרת. `supabase/tests/run.sh` בודק הרשאות על Postgres ריק |

`npm run build:local` בונה קובץ אחד שעובד בלי שרת. הנתונים נשמרים בדפדפן, עם גיבוי לקובץ.

`npm run build:claude` בונה את אותה מערכת לתצוגה בתוך Claude.
