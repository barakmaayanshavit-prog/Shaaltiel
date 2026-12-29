// בלי שירות AI באתר, שאלות ומסמכים עוברים בהעתקה אל Claude
const manual = () => Platform.local || Platform.ai === false;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => `<bdi class="n">${Number(n).toLocaleString('en', { maximumFractionDigits: 2 })} ₪</bdi>`;
const num = s => { s = String(s ?? '').replace(/[,\s₪]/g, ''); return s === '' ? null : Number(s); };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const show = s => s.split('-').reverse().map(Number).join('.');
const now = new Date(), today = iso(now);
const daysTo = s => { const [y, m, d] = s.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5); };
const store = { entries: {}, years: {}, tasks: {}, biz: {}, drafts: {} };
let db = null, editing = null, sel = { y: 2020, p: 'self' }, dirty = false;
const PEOPLE = { self: Platform.names.a, spouse: Platform.names.b };

/* טלפון: אותם מסכים, קצרים יותר. מעל 640 שום דבר כאן לא פועל */
const phone = matchMedia('(max-width:640px)');
const FOLD = { go: 'איך עוברים בין המסלולים?', own: 'משימות נוספות', inv: 'המסמך הרשמי יוצא רק מתוכנה רשומה. איך זה עובד?', doc: 'כך ייראה המסמך', when: 'איזה מסמך מתי', calc: 'איך מחשבים?', close: 'איך סוגרים תקופה, ב-4 צעדים', year: 'במהלך השנה', ask: 'סיכום לחוות דעת נוספת (לא חובה)', ver: 'גיבוי וגרסה' };
// הטקסט לא נמחק: האלמנטים עצמם עוברים לתוך details, וחוזרים למקומם במסך רחב
const folds = () => {
  const f = document.activeElement;
  for (const k of Object.keys(FOLD)) {
    const id = 'mf-' + k, box = $(id);
    if (!phone.matches) { if (box) { box.firstElementChild.remove(); box.replaceWith(...box.childNodes); } continue; }
    if (box) continue;
    const els = [...document.querySelectorAll(`[data-f="${k}"]`)]; if (!els.length) continue;
    if (k === 'ver' && els[0].nextElementSibling) els.push(els[0].nextElementSibling);
    const d = document.createElement('details'), s = document.createElement('summary'); d.id = id; d.className = 'acc mf'; s.textContent = k !== 'ver' ? FOLD[k] : $('out') ? 'גיבוי, גרסה ויציאה' : $('bk-save') ? FOLD[k] : 'גרסה';
    els[0].before(d); d.append(s, ...els);
  }
  if (f?.isConnected && f !== document.activeElement) f.focus({ preventScroll: true });
};

/* מועדים */
const dl = [];
let nextDl = null;
for (let y = 2020; y <= 2026; y++) dl.push(['tax', `${y + 6}-12-31`, `סגירת בקשות ההחזר ל-${y}`, 'אחרי המועד אי אפשר לבקש החזר על השנה הזו.']);
dl.push(['biz', '2026-12-31', 'הפקדות לפנסיה ולהשתלמות, אם הייתה הכנסה כעצמאית ב-2026', 'הכסף צריך להיקלט בקופה עד המועד.']);
for (let y = now.getFullYear(); y < now.getFullYear() + 2; y++) for (let m = 1; m <= 11; m += 2) {
  const e = m + 2 > 12 ? [y + 1, 1] : [y, m + 2];
  dl.push(['biz', `${e[0]}-${String(e[1]).padStart(2, '0')}-15`, `דוח מע״מ לחודשים ${m}–${m + 1}/${y}`, 'רק אחרי פתיחת התיק. בדיווח ותשלום מקוונים בדרך כלל עד ה-19. מדווחים גם בלי פעילות.']);
}
for (let y = now.getFullYear(); y < now.getFullYear() + 2; y++) dl.push(['biz', `${y}-05-31`, `דוח שנתי 1301 לשנת ${y - 1}`, 'למי שחייב בדוח ומגיש באופן מקוון. דרך יועץ מס ייתכן מועד מאוחר יותר.']);
// מועדים של העסק מתחילים רק אחרי תאריך הפתיחה
const mine = d => d[0] !== 'biz' || !store.biz.profile?.start || d[1] > store.biz.profile.start && !(d[2].includes('1301') && +d[1].slice(0, 4) <= +store.biz.profile.start.slice(0, 4));
const drawDeadlines = track => {
  const next = dl.filter(d => d[0] === track && d[1] >= today && mine(d)).map(d => d.slice(1)).sort((x, y) => x[0] < y[0] ? -1 : 1), span = 370, pos = d => (d / span * 100).toFixed(2);
  nextDl = next[0];
  $('days').textContent = daysTo(next[0][0]);
  $('what').textContent = `ימים עד ${next[0][1]}, ${show(next[0][0])}`;
  $('dl-' + track).innerHTML = next.slice(0, 5).map(d => `<li><b class="n">${show(d[0])}</b><strong>${d[1]}</strong><p class="soft">${d[2]}</p></li>`).join('');
  let h = '';
  for (let k = 0; k < 13; k++) {
    const m = new Date(now.getFullYear(), now.getMonth() + k, 1), d = daysTo(iso(m));
    if (d >= 0 && d < span) h += `<i style="right:${pos(d)}%"></i>` + (k % 3 === 1 ? `<span style="right:${pos(d + 6)}%">${m.getMonth() + 1}/${m.getFullYear()}</span>` : '');
  }
  $('scale').innerHTML = h + [...new Set(next.map(d => d[0]))].filter(d => daysTo(d) < span).map(d => `<u style="right:${pos(daysTo(d))}%"></u>`).join('');
};

/* ניווט: שני מסלולים */
const TRACKS = {
  tax: [['tax-steps', 'צעד אחר צעד'], ['tax-todo', 'כל המשימות'], ['tax-years', 'חישוב לפי שנה']],
  biz: [['biz-home', 'התמונה המלאה'], ['biz-open', 'שלב אחר שלב'], ['biz-todo', 'כל המשימות'], ['biz-invoices', 'חשבוניות וקבלות'], ['biz-book', 'הכנסות והוצאות'], ['biz-reports', 'דיווחים ורווח'], ['biz-ask', 'לשאול את שאלתיאל']] };
const OLD = { vat: 'biz-book', years: 'tax-years', today: 'tax-steps', tasks: 'tax-steps' };
const VIEWS = Object.values(TRACKS).flat().map(v => v[0]);
let track = null;
/* בטלפון: שלושה פריטים עיקריים בעסק, והשאר תחת "עוד" */
const MAIN = { biz: { 'biz-home': 'התמונה המלאה', 'biz-open': 'שלב אחר שלב', 'biz-invoices': 'חשבוניות' } };
const drawSub = t => {
  const a = (k, l) => `<a href="#${k}">${l}</a>`, m = phone.matches && MAIN[t];
  $('sub').innerHTML = !m ? TRACKS[t].map(x => a(...x)).join('') : Object.entries(m).map(x => a(...x)).join('') + `<button type="button" id="sub-m" aria-expanded="false" aria-controls="sub-x">עוד</button><div id="sub-x" hidden>${TRACKS[t].filter(([k]) => !m[k]).map(x => a(...x)).join('')}</div>`;
};
const markSub = v => {
  document.querySelectorAll('#sub a').forEach(x => x.hash === '#' + v ? (x.setAttribute('aria-current', 'page'), phone.matches || x.scrollIntoView({ block: 'nearest', inline: 'nearest' })) : x.removeAttribute('aria-current'));
  $('sub-m')?.classList.toggle('on', !!document.querySelector('#sub-x [aria-current]'));
};
const more = on => { if ($('sub-m')) { $('sub-x').hidden = !on; $('sub-m').setAttribute('aria-expanded', String(on)); } };
document.addEventListener('click', e => more(!!e.target.closest?.('#sub-m') && $('sub-x').hidden));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('sub-x')?.hidden === false) { more(false); $('sub-m').focus(); } });
// dp = שלב פתוח ככרטיס, dk = יש פס פעולה מעל הסרגל התחתון
const dock = () => {
  const v = VIEWS.find(k => !$('v-' + k).hidden), step = (v === 'tax-steps' || v === 'biz-open') && deep[track];
  document.body.classList.toggle('dp', phone.matches && !!step); document.body.classList.toggle('dk', phone.matches && !!(step || ['biz-invoices', 'biz-book', 'tax-years'].includes(v)));
};
const drawTag = () => {
  const left = track === 'biz' ? bizLeft().l.length : 0, y = nextDl?.[1].match(/^סגירת בקשות ההחזר ל-(\d+)$/)?.[1], n = nextDl ? daysTo(nextDl[0]) : 0, d = n === 0 ? 'היום' : n === 1 ? 'יום אחד' : n + ' ימים';
  $('tag').hidden = !track; $('glo2').hidden = !!track; if (!track) return;
  $('tag').textContent = left ? (left === 1 ? 'נשאר שלב אחד' : `נשארו ${left} שלבים`) : y ? `${d} ל-${y}` : `${d}${n ? ' עד' : ','} ${show(nextDl[0])}`;
  $('tag').title = left ? '' : nextDl[1];
};
const route = () => {
  let v = location.hash.slice(1); if (v === 'main') return;
  v = OLD[v] || v;
  const first = v === 'start' || !VIEWS.includes(v);
  $('v-start').hidden = !first; $('sub').hidden = first; document.body.classList.toggle('st', first);
  if (first) { VIEWS.forEach(k => $('v-' + k).hidden = true); track = null; ['tax', 'biz'].forEach(k => $('go-' + k).removeAttribute('aria-current')); $('go-home').setAttribute('aria-current', 'page'); drawHead(); return; }
  $('go-home').removeAttribute('aria-current');
  if (!location.hash) try { history.replaceState(null, '', '#' + v); } catch {}
  const t = v.split('-')[0];
  VIEWS.forEach(k => $('v-' + k).hidden = k !== v);
  if (t !== track) {
    track = t; drawDeadlines(t);
    drawSub(t);
    ['tax', 'biz'].forEach(k => k === t ? $('go-' + k).setAttribute('aria-current', 'true') : $('go-' + k).removeAttribute('aria-current'));
  }
  markSub(v); drawHead();
};
addEventListener('hashchange', route);
document.querySelectorAll('a[href="#start"]').forEach(a => a.addEventListener('click', () => setTimeout(() => scrollTo(0, 0), 30)));

/* שמירה */
const say = (t, bad) => { $('status').textContent = t; $('status').className = bad ? 'err' : 'soft'; };
const save = async (c, id, data) => {
  if (!db) { say('אין חיבור לנתונים, ולכן זה לא נשמר. פתחו את הדף כשאתם מחוברים לחשבון.', 1); return false; }
  try { const d = db.doc(`${c}/${id}`); data ? await d.set(data) : await d.delete(); say(data ? 'נשמר.' : 'נמחק.'); return true; }
  catch (e) { say('לא נשמר. ייתכן שאין לכם הרשאת עריכה או שהחיבור נותק. נסו שוב.', 1); return false; }
};
let undo = null, tt;
const toast = (text, fn) => { undo = fn; $('toast').firstElementChild.textContent = text; $('toast').lastElementChild.hidden = !fn; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 9000); };
$('toast').lastElementChild.onclick = () => { $('toast').hidden = true; undo && undo(); };
const newId = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* מע"מ */
const CATS = {
  insurance: ['ביטוח אחריות מקצועית', '', 'לבדוק אם יש בכלל מע״מ בחשבונית.'],
  course: ['השתלמות מקצועית', '', 'שמירה על רמה מקצועית קיימת מוכרת בדרך כלל. תואר או הכשרה חדשה: לשאול את שאלתיאל.'],
  gear: ['ציוד לעבודה כעצמאית', '1', 'ציוד לאורך שנים נפרס לפחת במס הכנסה. ציוד שמשמש רק בעבודה השכירה אינו הוצאה של העסק.'],
  phone: ['טלפון ואינטרנט', '', 'הוצאה מעורבת. החלק לקיזוז תלוי בשימוש בפועל.'],
  car: ['אחזקת רכב', '', 'המע״מ על קניית רכב פרטי לא מקוזז. באחזקה, החלק תלוי בשימוש. במס הכנסה מקובל 45%.'],
  office: ['ציוד משרדי ותוכנה', '1', ''],
  pro: ['יועץ מס, הנהלת חשבונות', '1', ''],
  food: ['כיבוד', '0', 'במס הכנסה 80% מכיבוד קל במקום העיסוק. מע״מ: לשאול את שאלתיאל.'],
  other: ['אחר', '', 'אם לא ברור כמה מוכר, לא לקזז עד שמבררים עם שאלתיאל.'] };
$('e-cat').innerHTML = Object.entries(CATS).map(([k, c]) => `<option value="${k}">${c[0]}</option>`).join('');
const IT = { office: 100, pro: 100, car: 45, food: 80 };
const F = ['type', 'date', 'party', 'doc_no', 'net', 'vat', 'allocation_no', 'cat', 'vat_share', 'it_pct'];
{
  let h = '';
  for (let y = 2026; y <= now.getFullYear() + 1; y++) for (let m = 1; m <= 11; m += 2)
    h += `<option value="${y}-${String(m).padStart(2, '0')}-01|${iso(new Date(y, m + 1, 0))}">${m}–${m + 1}/${y}</option>`;
  $('period').innerHTML = h;
  const cur = [...$('period').options].find(o => { const [a, b] = o.value.split('|'); return today >= a && today <= b; });
  if (cur) $('period').value = cur.value;
}
const kind = () => {
  const x = $('e-type').value === 'expense';
  document.querySelectorAll('.x').forEach(e => e.hidden = !x);
  $('plabel').textContent = x ? 'שם הספק' : 'שם המרפאה';
  $('cathint').textContent = CATS[$('e-cat').value][2];
};
$('e-type').onchange = kind;
$('e-cat').onchange = () => { $('e-vat_share').value = CATS[$('e-cat').value][1]; $('e-it_pct').value = IT[$('e-cat').value] ?? ''; kind(); };
$('e-net').oninput = () => { const n = num($('e-net').value); $('e-vat').value = n ? +(n * RATES.vat.rate).toFixed(2) : ''; };
$('split').onclick = () => {
  const g = num($('e-net').value); if (!g) { $('ferr').textContent = 'כתבו קודם את הסכום הכולל בשדה הסכום.'; return; }
  const net = +(g / (1 + RATES.vat.rate)).toFixed(2); $('e-net').value = net; $('e-vat').value = +(g - net).toFixed(2); $('ferr').textContent = '';
};
const resetF = () => { editing = null; F.forEach(k => $('e-' + k).value = { type: 'income', cat: 'insurance' }[k] || ''); $('ftitle').textContent = 'חשבונית חדשה'; $('fcancel').hidden = true; $('ferr').textContent = ''; kind(); };
$('fcancel').onclick = resetF;
$('f').onsubmit = async e => {
  e.preventDefault();
  const r = {}; F.forEach(k => r[k] = $('e-' + k).value.trim());
  ['net', 'vat'].forEach(k => { const n = num(r[k]); r[k] = n == null ? '' : n; });
  if (r.type === 'income') { r.cat = ''; r.vat_share = ''; r.it_pct = ''; }
  else if (r.it_pct !== '') { const p = num(r.it_pct); if (!(p >= 0 && p <= 100)) { $('ferr').textContent = 'האחוז המוכר במס הכנסה צריך להיות בין 0 ל-100'; return; } r.it_pct = p; }
  const bad = [!r.date && 'תאריך', !r.party && 'שם', !r.doc_no && 'מספר חשבונית', !(r.net > 0) && 'סכום תקין', !(r.vat !== '' && r.vat >= 0) && 'מע״מ תקין'].filter(Boolean);
  if (bad.length) { $('ferr').textContent = 'חסר: ' + bad.join(', '); return; }
  if (await save('entries', editing || newId(), r)) {
    const p = [...$('period').options].find(o => { const [a, b] = o.value.split('|'); return r.date >= a && r.date <= b; });
    if (p) $('period').value = p.value;
    resetF(); drawVat();
  }
};
const inPeriod = () => { const [a, b] = $('period').value.split('|'); return Object.entries(store.entries).map(([id, r]) => ({ ...r, id })).filter(r => r.date >= a && r.date <= b).sort((x, y) => x.date < y.date ? 1 : -1); };
const drawVat = () => {
  const [a, b] = $('period').value.split('|'), rows = inPeriod(), v = Engine.vat([...rows].reverse(), a, b), why = Object.fromEntries(v.blocked.map(x => [x.r.id, x.why]));
  $('vsum').innerHTML = `<div>הכנסות לפני מע״מ<b>${money(v.sales)}</b></div><div>מע״מ שגבינו<b>${money(v.out)}</b></div><div>מע״מ לקיזוז<b>${money(v.inp)}</b></div><div class="key">${v.pay < 0 ? 'להחזר' : 'לתשלום'}<b>${money(Math.abs(v.pay))}</b></div>`;
  $('vwarn').innerHTML = (v.blocked.length ? `<p class="err">${v.blocked.length === 1 ? 'חשבונית אחת לא נספרה' : v.blocked.length + ' חשבוניות לא נספרו'} בסכום. לתקן לפני דיווח.</p>` : '') +
    (v.stale ? `<p class="err">שיעור המע״מ אומת רק עד ${show(RATES.vat.verified_through)}. לבדוק שהוא עדיין 18% לפני דיווח.</p>` : '');
  $('list').innerHTML = rows.length ? `<table><thead><tr><th>תאריך</th><th>ממי / למי</th><th>לפני מע״מ</th><th>מע״מ</th><th></th></tr></thead><tbody>` + rows.map(r =>
    `<tr><td class="n">${esc(show(r.date))}</td><td>${esc(r.party)}<br><span class="soft">${r.type === 'income' ? 'הכנסה' : 'הוצאה' + (CATS[r.cat] ? ': ' + CATS[r.cat][0] : '')}, מס׳ ${esc(r.doc_no)}</span>${why[r.id] ? `<br><span class="err">${esc(why[r.id])}</span>` : ''}</td><td>${money(r.net)}</td><td>${money(r.vat)}</td><td><div class="row"><button type="button" data-ed="${esc(r.id)}" aria-label="עריכת חשבונית ${esc(r.doc_no)}">עריכה</button><button type="button" data-rm="${esc(r.id)}" aria-label="מחיקת חשבונית ${esc(r.doc_no)}">מחיקה</button></div></td></tr>`).join('') + '</tbody></table>'
    : '<p>אין עדיין חשבוניות בתקופה הזו. הוסיפו את הראשונה בטופס למעלה.</p>';
};
$('period').onchange = drawVat;
$('list').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.ed) { const r = store.entries[b.dataset.ed]; F.forEach(k => $('e-' + k).value = r[k] ?? ''); if (!r.cat) $('e-cat').value = 'insurance'; editing = b.dataset.ed; $('ftitle').textContent = 'עריכת חשבונית'; $('fcancel').hidden = false; kind(); $('e-date').focus(); $('f').scrollIntoView({ block: 'start' }); }
  else { const id = b.dataset.rm, old = { ...store.entries[id] }; if (await save('entries', id, null)) { if (editing === id) resetF(); toast('החשבונית נמחקה', () => save('entries', id, old)); } }
};
$('csv').onclick = async () => {
  const cols = ['type', 'date', 'party', 'doc_no', 'net', 'vat', 'allocation_no', 'vat_share', 'cat', 'it_pct'];
  const cell = v => { v = String(v ?? ''); if (/^[=+\-@]/.test(v) && isNaN(v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  try { await navigator.clipboard.writeText([cols.join(','), ...inPeriod().map(r => cols.map(c => cell(r[c])).join(','))].join('\n')); say('הועתק. אפשר להדביק לקובץ או להודעה ליועץ.'); if (phone.matches) toast('הועתק.', null); } catch { say('ההעתקה נחסמה בדפדפן.', 1); }
};

/* שנים */
const Y1 = [['salary_taxable', 'שכר חייב במס', 'שדה 158/172, סכום מכל טופסי 106'], ['tax_withheld', 'מס הכנסה שנוכה', 'שדה 042, סכום מכל הטפסים'], ['employee_pension_deposit', 'הפקדת עובד לפנסיה', 'החלק שנוכה מהשכר. אם אין, 0'], ['base_points', 'נקודות זיכוי בלי ילדים', 'אישה 2.75, גבר 2.25, ועוד תואר, שחרור ועוד'], ['child_ages', 'גילי הילדים בשנה הזו', '0 = שנת הלידה. כמה ילדים: 0, 3'], ['donations', 'תרומות מוכרות', 'סעיף 46, עם קבלות']];
const Y2 = [['business_income', 'הכנסות העסק', 'לפני מע״מ'], ['business_expenses', 'הוצאות מוכרות', 'אחרי אחוזי ההכרה, לפני מע״מ'], ['btl_self_paid', 'ביטוח לאומי ששולם כעצמאית', '52% ממנו מנוכים'], ['advances_paid', 'מקדמות ששולמו', ''], ['hishtalmut_self_deposit', 'הפקדה לקרן השתלמות כעצמאית', ''], ['hishtalmut_salary_base', 'שכר שממנו הופקד לקרן כשכירה', 'מקטין את התקרה. אם אין, 0'], ['pension_deduction_approved', 'ניכוי פנסיה כעצמאית', 'רק סכום שיועץ מס אישר']];
const field = ([k, l, h]) => `<label for="y-${k}">${l}${h ? `<br><small>${h}</small>` : ''}<input id="y-${k}" inputmode="${k === 'child_ages' ? 'text' : 'decimal'}" dir="ltr" autocomplete="off"></label>`;
$('ybase').innerHTML = Y1.map(field).join('');
$('ybizf').innerHTML = Y2.map(field).join('') + `<label for="y-micro" class="row"><input id="y-micro" type="checkbox" style="width:22px;min-height:22px;flex:none"> עסק זעיר: 30% במקום הוצאות</label>`;
const ALL = [...Y1, ...Y2].map(f => f[0]);
const parse = (raw, y, p) => {
  const x = { year: y, parent_side: p === 'self' ? 'mother' : 'father', micro_business: !!raw.micro };
  for (const k of ALL) if (k !== 'child_ages') { const n = num(raw[k]); if (n != null && (!isFinite(n) || n < 0)) throw new Engine.Stop('מספר לא תקין: ' + [...Y1, ...Y2].find(f => f[0] === k)[1]); x[k] = n; }
  const c = String(raw.child_ages || '').split(/[,\s]+/).filter(Boolean).map(Number);
  if (c.some(a => !Number.isInteger(a) || a < 0 || a > 60)) throw new Engine.Stop('גילי ילדים לא תקינים');
  x.child_ages = c; return x;
};
const calc = (raw, y, p) => { try { return Engine.annual(parse(raw, y, p)); } catch (e) { if (e instanceof Engine.Stop) return { stop: e.message }; throw e; } };
const rawY = () => { const r = { micro: $('y-micro').checked }; ALL.forEach(k => r[k] = $('y-' + k).value.trim()); return r; };
const verdict = r => r.bal >= 0 ? 'החזר' : 'חוב';
const drawYears = () => {
  let h = '';
  for (let y = 2020; y <= 2026; y++) h += `<tr><td class="n">${y}</td>` + Object.keys(PEOPLE).map(p => {
    const d = store.years[`${y}-${p}`], r = d && calc(d, y, p), t = !d ? 'למילוי' : r.stop ? 'חסר נתון' : `${verdict(r)} ${money(Math.abs(r.bal))}`;
    return `<td><button type="button" data-y="${y}" data-p="${p}" aria-label="${esc(PEOPLE[p])} ${y}" aria-pressed="${sel.y === y && sel.p === p}"><span class="mb">${esc(PEOPLE[p])}</span>${t}</button></td>`;
  }).join('') + `<td class="${y === 2020 ? 'err' : ''} n"><span class="mb">החזר עד </span>31.12.${y + 6}</td></tr>`;
  $('yt').innerHTML = h;
};
const drawRes = () => {
  const r = calc(rawY(), sel.y, sel.p);
  $('yres').innerHTML = r.stop ? `<p>${esc(r.stop)}</p>` : `${verdict(r)} משוער<br><b>${money(Math.abs(r.bal))}</b><p class="soft">שילמנו ${money(r.paid)}, המס המחושב ${money(r.due)}. הכנסה חייבת ${money(r.taxable)}, ${r.points} נקודות זיכוי.</p>` + r.flags.map(f => `<p class="err">${esc(f)}</p>`).join('');
};
const HINT = (y, p) => [
  p === 'self' && [2022, 2023, 2024].includes(y) ? 'מי שסיימה רפואת שיניים ב-2021 זכאית לנקודה אחת ב-2022 או ב-2023, לבחירתה, ולחצי נקודה בשנה שאחריה.' : '',
  p === 'self' && y === 2026 ? 'מי שסיימה תואר שני ב-2025 עשויה להיות זכאית לחצי נקודה ב-2026 וב-2027. לאמת שהתואר מזכה.' : '',
  y >= 2026 ? 'אם לאחד מבני הזוג יש תיק עצמאי, בדרך כלל שניכם נכללים בדוח 1301 אחד, וההחזר מתקבל דרכו.' : ''].filter(Boolean).join(' ');
const loadY = () => {
  const d = store.years[`${sel.y}-${sel.p}`] || {}; dirty = false;
  ALL.forEach(k => $('y-' + k).value = d[k] ?? (k === 'base_points' ? (sel.p === 'self' ? '2.75' : '2.25') : ''));
  $('y-micro').checked = !!d.micro; $('ybiz').open = !!num(d.business_income);
  $('ytitle').textContent = `${PEOPLE[sel.p]}, ${sel.y}`; $('yhint').textContent = HINT(sel.y, sel.p); drawRes(); drawYears();
};
$('yt').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (dirty) { say('יש שינויים שלא נשמרו בשנה הפתוחה. שמרו או נקו לפני מעבר.', 1); $('status').scrollIntoView({ block: 'center' }); return; }
  sel = { y: +b.dataset.y, p: b.dataset.p }; loadY(); $('ytitle').scrollIntoView({ block: 'center' }); $('y-salary_taxable').focus({ preventScroll: true });
};
$('y').oninput = () => { dirty = true; drawRes(); };
$('y').onsubmit = async e => { e.preventDefault(); const raw = rawY(), k = `${sel.y}-${sel.p}`; if (await save('years', k, raw)) { store.years[k] = raw; dirty = false; drawYears(); toast('השנה נשמרה', null); } };
$('yclear').onclick = async () => { const k = `${sel.y}-${sel.p}`, old = store.years[k]; if (!old) return loadY(); if (await save('years', k, null)) { delete store.years[k]; loadY(); toast('השנה נוקתה', () => save('years', k, old)); } };

