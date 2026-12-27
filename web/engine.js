// אותו חישוב כמו tax_engine.py בסקיל. שינוי כאן מחייב שינוי שם.
var Engine = (R => {
  const T = R.income_tax, rnd = x => Math.floor(x + 0.5);
  class Stop extends Error {}
  const rate = (t, y, what) => { if (!(y in t)) throw new Stop(`אין ערך מאומת לשנת ${y}: ${what}`); return t[y]; };
  const tax = (inc, y) => {
    let sum = 0, prev = 0;
    [...rate(T.monthly_brackets, y, 'מדרגות מס').map(m => m * 12), Infinity].forEach((lim, i) => {
      sum += Math.max(0, Math.min(inc, lim) - prev) * T.bracket_rates[i]; prev = lim;
    });
    return sum + Math.max(0, inc - T.surtax_threshold[y]) * 0.03;
  };
  const child = (y, age, side) => {
    const m = side === 'mother';
    if (age < 0 || age > 18) return 0;
    if (age === 18) return m ? 0.5 : 0;
    if (y >= 2024) return age <= 5 ? [2.5, 4.5, 4.5, 3.5, 2.5, 2.5][age] : m ? 2 : 1;
    if (age <= 5) return age === 0 ? 1.5 : 2.5;
    if (y >= 2022 && age <= 12) return m ? 2 : 1;
    return m ? 1 : 0;
  };
  const hisht = (y, inc, sal) => {
    const h = rate(R.hishtalmut_self, y, 'קרן השתלמות');
    return Math.max(0, Math.min(Math.max(0, h.ceiling - Math.min(sal, h.salary_cap)), inc)) * R.hishtalmut_self.rate;
  };
  // חודשי. ההנחה: השכר ממלא קודם את המדרגה המופחתת
  const btl = (y, inc, sal, hours) => {
    const b = rate(R.btl, y, 'ביטוח לאומי');
    if (!(hours >= b.def_hours || inc > b.def_income || (hours >= b.def_hours_low && inc > b.def_income_low)))
      throw new Stop('לפי הנתונים לא מתקיימת ההגדרה של "עובדת עצמאית" בביטוח הלאומי. ייתכן חיוב כהכנסה שלא מעבודה, ובלי כיסוי לפגיעה בעבודה כעצמאית. לבדוק מול ביטוח לאומי.');
    const base = Math.min(sal <= 0 ? Math.max(inc, b.min) : inc, Math.max(0, b.max - sal)), low = Math.min(base, Math.max(0, b.tier - sal));
    return low * b.low + (base - low) * b.high;
  };
  const pensionMin = (y, inc) => {
    const p = rate(R.mandatory_pension, y, 'פנסיית חובה'), m = inc / 12, half = p.avg_wage / 2;
    return (Math.min(m, half) * p.low + Math.max(0, Math.min(m, p.avg_wage) - half) * p.high) * 12;
  };
  const allocLimit = d => R.vat.allocation.reduce((l, [s, a]) => d >= s ? a : l, null);
  const SHARE = { '1': 1, '2/3': 2 / 3, '1/4': 1 / 4, '0': 0 };

  // סיבת חסימה לחשבונית אחת, או null אם היא תקינה
  const check = r => {
    const net = Number(r.net), vat = Number(r.vat);
    if (!r.date || !r.doc_no || !r.party || r.net === '' || r.vat === '' || !isFinite(net) || !isFinite(vat)) return 'נתון חסר או לא תקין';
    if (vat && Math.abs(net * R.vat.rate - vat) > 1) return 'סכום המע"מ אינו 18% מהסכום';
    if (r.type === 'income' && !vat) return 'הכנסה בלי מע"מ. צריך לאמת';
    const lim = allocLimit(r.date);
    if (vat && lim && net > lim && !(r.allocation_no || '').trim()) return `מעל ${lim.toLocaleString('en')} ₪ ובלי מספר הקצאה`;
    if (r.type === 'expense' && !(r.vat_share in SHARE)) return 'לא נבחר כמה מהמע"מ לקזז';
    return null;
  };
  const vat = (rows, start, end) => {
    let sales = 0, out = 0, inp = 0; const blocked = [], seen = new Set();
    for (const r of rows) {
      if (r.date && (r.date < start || r.date > end)) continue;
      const key = [r.type, r.party, r.doc_no].join('|');
      const why = seen.has(key) ? 'מסמך כפול' : check(r);
      seen.add(key);
      if (why) { blocked.push({ r, why }); continue; }
      if (r.type === 'income') { sales += +r.net; out += +r.vat; } else inp += r.vat * SHARE[r.vat_share];
    }
    return { sales: rnd(sales), out: rnd(out), inp: rnd(inp), pay: rnd(out - inp), blocked,
      stale: end > R.vat.verified_through };
  };

  // רווח והפסד לשנה. מע"מ שלא קוזז נוסף לעלות ההוצאה
  const profit = (rows, y) => {
    const mine = rows.filter(r => (r.date || '').startsWith(y + '-')), cats = {}, open = [];
    let inc = 0, exp = 0;
    for (const r of mine) {
      if (check(r)) { open.push(r); continue; }
      if (r.type === 'income') { inc += +r.net; continue; }
      if (r.it_pct == null || r.it_pct === '') { open.push(r); continue; }
      const v = (+r.net + r.vat * (1 - SHARE[r.vat_share])) * r.it_pct / 100;
      exp += v; cats[r.cat] = (cats[r.cat] || 0) + v;
    }
    return { inc: rnd(inc), exp: rnd(exp), profit: rnd(inc - exp), cats, open };
  };

  const annual = x => {
    const names = { salary_taxable: 'שכר חייב במס', tax_withheld: 'מס שנוכה', base_points: 'נקודות זיכוי', employee_pension_deposit: 'הפקדת עובד לפנסיה' };
    const missing = Object.keys(names).filter(k => x[k] == null);
    if (missing.length) throw new Stop('חסר: ' + missing.map(k => names[k]).join(', '));
    const y = x.year, g = k => x[k] || 0, flags = [];
    if (g('other_income')) throw new Stop('הכנסה אחרת אינה נתמכת. דורש בדיקה פרטנית');
    const turn = g('business_income'); let profit = 0;
    if (turn) {
      flags.push('יש הכנסה מעסק: מגישים דוח 1301, לא טופס 135');
      if (x.micro_business) {
        if (turn > rate(R.micro_business_ceiling, y, 'עסק זעיר')) throw new Stop('המחזור מעל תקרת עסק זעיר');
        if (['business_expenses', 'btl_self_paid', 'hishtalmut_self_deposit', 'pension_deduction_approved'].some(g)) throw new Stop('עסק זעיר עם ניכויים נוספים: דורש בדיקה פרטנית');
        profit = turn * 0.7; flags.push('עסק זעיר: לוודא זכאות');
      } else profit = turn - g('business_expenses');
    }
    if (profit < 0) throw new Stop('הפסד מעסק: דורש בדיקה פרטנית');
    const dB = g('btl_self_paid') * R.btl_deduction_share; let dH = 0;
    if (g('hishtalmut_self_deposit')) {
      if (x.hishtalmut_salary_base == null) throw new Stop('חסר השכר שממנו הופקד לקרן השתלמות');
      dH = Math.min(g('hishtalmut_self_deposit'), hisht(y, profit, x.hishtalmut_salary_base));
    }
    const dP = g('pension_deduction_approved');
    if (dP || g('pension_credit_base_approved')) flags.push('הטבת פנסיה כעצמאית: הסכום דורש בדיקה פרטנית');
    const taxable = Math.max(0, x.salary_taxable + profit - dB - dH - dP);
    const points = x.base_points + (x.child_ages || []).reduce((s, a) => s + child(y, a, x.parent_side), 0);
    const gross = tax(taxable, y), cp = points * T.point_annual[y];
    const pens = (Math.min(x.employee_pension_deposit, T.employee_pension_credit_cap[y]) + g('pension_credit_base_approved')) * 0.35;
    const don = g('donations'), cd = don > T.donation_min[y] ? Math.min(don, taxable * 0.3) * 0.35 : 0;
    const due = Math.max(0, gross - cp - pens - cd), paid = x.tax_withheld + g('advances_paid'), bal = rnd(paid - due);
    if (!turn && bal < 0) flags.push('יוצא חוב. לא להגיש לפני בירור');
    if (y === 2020) flags.push('מדרגות 2020 ממקור משני. לאמת בסימולטור של רשות המסים');
    return { taxable: rnd(taxable), gross: rnd(gross), points, credits: rnd(cp + pens + cd), due: rnd(due), paid: rnd(paid), bal, flags };
  };
  return { tax, vat, annual, check, allocLimit, btl, pensionMin, hisht, profit, Stop };
})(RATES);
if (typeof module !== 'undefined') module.exports = Engine;
