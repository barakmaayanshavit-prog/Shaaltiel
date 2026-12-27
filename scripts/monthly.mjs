// דוח לבדיקה החודשית: מה ישן ומה חסר. לא משנה כללים.
import { readFileSync } from 'node:fs';
export function report(R, today) {
  const y = +today.slice(0, 4), miss = [], days = Math.floor((new Date(today) - new Date(R.checked)) / 864e5);
  if (today > R.vat.verified_through) miss.push(`שיעור המע"מ אומת רק עד ${R.vat.verified_through}`);
  for (const [k, v] of Object.entries({ 'מדרגות מס הכנסה': R.income_tax.monthly_brackets, 'נקודת זיכוי': R.income_tax.point_annual, 'סף מס יסף': R.income_tax.surtax_threshold, 'מינימום תרומות': R.income_tax.donation_min, 'תקרת זיכוי פנסיה': R.income_tax.employee_pension_credit_cap, 'עסק זעיר': R.micro_business_ceiling, 'קרן השתלמות': R.hishtalmut_self, 'ביטוח לאומי': R.btl, 'פנסיית חובה': R.mandatory_pension }))
    if (!(y in v)) miss.push(`${k}: אין נתון ל-${y}`);
  return `הבדיקה האחרונה: ${R.checked}, לפני ${days} ימים.\n\n${miss.length ? 'חסר:\n' + miss.map(m => '- [ ] ' + m).join('\n') : 'אין שנה חסרה.'}\n\nלבדיקה בכל חודש:
- [ ] שיעור מע"מ, סף מספר הקצאה ותקרת דיווח דו-חודשי
- [ ] מדרגות, נקודות זיכוי ותקרות
- [ ] ביטוח לאומי: מדרגה מופחתת, תקרה, שיעורים והגדרת עצמאי
- [ ] פנסיה, קרן השתלמות ועסק זעיר
- [ ] מועדי הגשה, דחיות ושינויים בטפסים 821, 5329, 6101, 135, 1301
- [ ] חקיקה חדשה שמשפיעה על חישוב, ולא רק על מספר

אם יש שינוי: מעדכנים את rules/, מוסיפים בדיקה, מעלים גרסה ב-package.json וב-CHANGELOG.md, ופותחים Pull Request.
אם אין: מעדכנים רק את checked ב-rules/rates.json.\n`;
}
if (process.argv[1] === new URL(import.meta.url).pathname) console.log(report(JSON.parse(readFileSync(new URL('../rules/rates.json', import.meta.url), 'utf8')), new Date().toISOString().slice(0, 10)));
