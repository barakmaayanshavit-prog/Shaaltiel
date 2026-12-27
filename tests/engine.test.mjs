import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import vm from 'node:vm';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const RATES = JSON.parse(read('rules/rates.json')), ctx = vm.createContext({ RATES });
vm.runInContext(read('web/engine.js'), ctx); const E = ctx.Engine, F = JSON.parse(read('tests/fixtures.json'));
const run = f => { try { return f(); } catch (e) { if (e instanceof E.Stop) return 'STOP'; throw e; } };
const same = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);
test('דוגמאות שפורסמו', () => {
  assert.equal(E.annual({ year: 2024, salary_taxable: 282000, tax_withheld: 89198, base_points: 2.75, employee_pension_deposit: 0 }).due, 48017);
  assert.equal(Math.round(E.hisht(2026, 140000, 100000)), 6300); assert.equal(Math.round(E.hisht(2026, 140000, 200000)), 4718);
  assert.ok(Math.abs(E.pensionMin(2026, 200000) - 14044) < 1);
});
// תוצאות שחושבו במימוש נפרד בפייתון
test('חישוב שנתי', () => { for (const [x, e] of F.annual) same(run(() => { const r = E.annual(x); return [r.taxable, r.due, r.bal, r.points]; }), e); });
test('מע"מ', () => { for (const [x, e] of F.vat) { const r = E.vat(x, '2026-05-01', '2026-06-30'); same([r.sales, r.out, r.inp, r.pay, r.blocked.length], e); } });
test('ביטוח לאומי ופנסיית חובה', () => { for (const [i, s, h, b, p] of F.btl) { const g = run(() => E.btl(2026, i, s, h)); b === null ? assert.equal(g, 'STOP') : assert.ok(Math.abs(g - b) < .01); assert.ok(Math.abs(E.pensionMin(2026, i * 12) - p) < .01); } });
test('שנה לא מאומתת נעצרת', () => { assert.equal(run(() => E.annual({ year: 2035, salary_taxable: 1, tax_withheld: 0, base_points: 2, employee_pension_deposit: 0 })), 'STOP'); assert.equal(E.vat([], '2035-01-01', '2035-02-28').stale, true); });
test('רווח והפסד', () => {
  const x = { type: 'expense', date: '2026-02-01', party: 'א', doc_no: '1', net: 1000, vat: 180, allocation_no: '', cat: 'car', vat_share: '2/3', it_pct: 45 };
  const r = E.profit([x, { ...x, doc_no: '2', it_pct: '' }, { ...x, type: 'income', party: 'ב', net: 4000, vat: 720 }], 2026);
  same([r.inc, r.exp, r.profit, r.open.length], [4000, 477, 3523, 1]);
});
