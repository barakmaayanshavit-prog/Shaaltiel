const addLog = async (id, e) => { const d = store.tasks[id] || {}; return save('tasks', id, { done: false, ...d, log: [e, ...(d.log || [])].slice(0, 6) }); };

/* קבצים: תמונות מוקטנות, PDF הופך לתמונות. הכול בדפדפן */
const toJpeg = (src, w, h) => new Promise(ok => { const k = Math.min(1, 1600 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height); c.toBlob(ok, 'image/jpeg', .85); });
let pdfjs = null;
const toImages = async files => {
  const out = [];
  for (const f of files) {
    if (f.size > 15e6) throw new Error('הקובץ גדול מ-15MB');
    if (f.type === 'application/pdf') {
      if (!pdfjs) { pdfjs = await import(new URL('vendor/pdf-4.10.38.js', document.baseURI)); pdfjs.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker-4.10.38.js', document.baseURI).href; }
      const doc = await pdfjs.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false }).promise;
      for (let n = 1; n <= doc.numPages; n++) { if (out.length >= 5) throw new Error('אפשר לבדוק עד 5 עמודים בכל פעם'); const p = await doc.getPage(n), v = p.getViewport({ scale: 2 }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; await p.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; out.push(await toJpeg(c, c.width, c.height)); }
    } else { if (out.length >= 5) throw new Error('אפשר לבדוק עד 5 עמודים בכל פעם'); const b = await createImageBitmap(f); out.push(await toJpeg(b, b.width, b.height)); }
  }
  return out;
};
const parseReview = text => {
  const j = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)), s = (x, n) => String(x ?? '').slice(0, n);
  if (!(j.verdict in VERD)) throw new Error('bad verdict');
  return { verdict: j.verdict, summary: s(j.summary, 600), issues: (Array.isArray(j.issues) ? j.issues : []).slice(0, 8).map(x => s(x, 300)), next: s(j.next, 400) };
};
const stepCtx = s => `${decideText(s.id) ? decideText(s.id) + '\n\n' : ''}${answers(s.id) ? 'תשובות בשלב הזה:\n' + answers(s.id) + '\n\n' : ''}פרטי ההכנה:\n${checkP(store.biz.profile || {}).map(x => '- ' + x[1]).join('\n') || 'לא מולאו'}${s.fields ? '\nמה תוכנן בטופס:\n' + table(s.fields()) : ''}\n\nמצב כללי:\n${summary()}`.slice(0, 18000);
const askText = (s, note) => `שלב: ${noTags(s.title)}\nהמטרה: ${s.goal}\nלפי מה לבדוק: ${s.check}\n\n${stepCtx(s)}\n\nמה כתבתי: ${note || 'מצורף מסמך לבדיקה'}`;
const reviewStep = async id => {
  const s = STEP[id], note = $('t-' + id).value.trim().slice(0, 3000), files = picked[id] || [];
  if (!note && !files.length) { errS[id] = 'כתבו שאלה או בחרו קובץ.'; return drawTasks(); }
  errS[id] = ''; working[id] = true; drawTasks();
  try {
    const images = await toImages(files), clean = s.title.replace(/<[^>]+>/g, '');
    const ctx = stepCtx(s);
    const r = await Platform.review({ images, context: ctx, text: `הצעד: ${clean}\nמה צריך להתקבל: ${s.goal} ${s.need}\nלפי מה בודקים: ${s.check}\nמספר תמונות מצורפות: ${images.length}\nמה המשתמש כתב: ${note || 'לא כתב תגובה'}` });
    const v = parseReview(r.text);
    if (await addLog(id, { at: today, note, files: files.map(f => f.name.slice(0, 80)), v })) { delete picked[id]; delete typed['t-' + id]; if ($('t-' + id)) $('t-' + id).value = ''; }
    else errS[id] = 'הבדיקה הסתיימה אבל לא נשמרה. נסו שוב.';
  } catch (x) { errS[id] = x?.code === 'not_configured' ? 'הבדיקה עוד לא הופעלה. אפשר לשמור תגובה בלבד.' : x?.code === 'not_granted' ? 'לא ניתן אישור לשליחה לבדיקה.' : x?.code === 'rate_limited' ? 'הגעתם למגבלת השימוש. נסו מאוחר יותר.' : x?.code === 'monthly_limit' ? 'נגמרה מכסת הבדיקות לחודש הזה. היא מתחדשת ב-1 בחודש.' : /[א-ת]/.test(x?.message || '') ? x.message : 'הבדיקה לא הצליחה. נסו שוב או העלו צילום ברור יותר.'; }
  working[id] = false; drawTasks();
};
$('main').addEventListener('change', e => { const id = e.target.dataset?.up; if (id) { picked[id] = [...e.target.files]; errS[id] = ''; drawTasks(); } });
$('main').addEventListener('click', async e => {
  const d = e.target.closest?.('button')?.dataset; if (!d) return;
  if (d.cf) copy(table(STEP[d.cf].fields()), 'הטבלה הועתקה.');
  if (d.au) copy(STEP[d.au].auto[+d.n1][1](), 'הועתק.');
  if (d.rv) reviewStep(d.rv);
  if (d.nt) { const x = $('t-' + d.nt), note = x.value.trim().slice(0, 3000); if (!note) { errS[d.nt] = 'כתבו תגובה.'; return drawTasks(); } errS[d.nt] = ''; if (await addLog(d.nt, { at: today, note })) { delete typed['t-' + d.nt]; if ($('t-' + d.nt)) $('t-' + d.nt).value = ''; toast('התגובה נשמרה', null); } }
});
$('main').addEventListener('change', async e => { const id = e.target.dataset?.k; if (id && !await save('tasks', id, { ...(store.tasks[id] || {}), done: e.target.checked })) e.target.checked = !e.target.checked; });
$('main').addEventListener('click', async e => { const id = e.target.dataset?.del; if (id) { const old = { ...store.tasks[id] }; if (await save('tasks', id, null)) toast('המשימה נמחקה', () => save('tasks', id, old)); } });
for (const t of ['tax', 'biz']) $('add-' + t).onsubmit = async e => { e.preventDefault(); const i = $('new-' + t), text = i.value.trim(); if (text && await save('tasks', newId(), { text, done: false, track: t })) i.value = ''; };

;

/* העתקה */
const copy = async (text, ok) => { try { await navigator.clipboard.writeText(text); say(ok); toast(ok, null); } catch { say('ההעתקה נחסמה בדפדפן.', 1); } };
const plain = n => Number(n).toLocaleString('en', { maximumFractionDigits: 2 }) + ' ₪';

/* דף הכנה לפתיחת התיק */
const P = ['start', 'turnover', 'hours', 'salary', 'rel', 'rate'];
let pDirty = false;
const prof = () => Object.fromEntries(P.map(k => [k, $('p-' + k).value.trim()]));
const checkP = p => {
  const out = [], t = num(p.turnover), s = num(p.salary), h = num(p.hours);
  if (p.start) out.push(p.start < today ? [1, 'הפעילות התחילה לפני פתיחת התיק. לפני שמגישים משהו, לברר איך מדווחים על התקופה שעברה. מותר לטפל בזה לבד, אבל כאן כדאי לשקול ייעוץ חד-פעמי.'] : [0, `תאריך תחילת הפעילות לכל הטפסים: ${show(p.start)}. התיק צריך להיות פתוח עד אז.`]);
  if (t) {
    out.push([0, `מחזור שנתי צפוי: ${plain(t)} לפני מע״מ. ${t > (now.getFullYear() > 2026 ? 1805000 : 1775000) ? 'מעל התקרה לדיווח דו-חודשי, ולכן הדיווח חודשי.' : 'הדיווח למע״מ יהיה בדרך כלל דו-חודשי.'}`]);
    const lim = RATES.micro_business_ceiling['2026'];
    out.push(t > lim ? [0, `עסק זעיר לא מתאים: המחזור מעל ${plain(lim)}.`] : p.rel === 'now' ? [1, 'עסק זעיר לא מתאים: המרפאה שמשלמת לה כעצמאית גם מעסיקה אותה כשכירה השנה.'] : p.rel === 'past' ? [1, 'עסק זעיר כנראה לא מתאים: יותר מ-25% מההכנסה מגיעים ממי שהעסיק אותה בשלוש השנים האחרונות.'] : p.rel === 'none' ? [0, 'אפשר לשקול עסק זעיר: 30% מההכנסות מוכרים כהוצאה בלי קבלות. משתלם רק אם ההוצאות נמוכות מזה.'] : [1, 'לסמן אם הייתה שכירה במרפאה הזו. זה קובע אם אפשר להיות עסק זעיר.']);
  }
  if (p.rel === 'now') out.push([1, 'אותה מרפאה גם מעסיקה וגם משלמת מול חשבונית. זה מצב רגיש ביחסי עבודה. לבדוק לפני שמתחילים.']);
  if (t && s != null && h != null) {
    try { out.push([0, `ביטוח לאומי ובריאות כעצמאית: בערך ${plain(Math.round(Engine.btl(2026, t / 12, s, h)))} בחודש, לפי נתוני 2026 ובהנחה שאין הוצאות.`]); }
    catch (e) { if (!(e instanceof Engine.Stop)) throw e; out.push([1, e.message]); }
  }
  return out;
};
const drawP = () => { const o = checkP(prof()); $('pout').innerHTML = o.length ? o.map(x => `<p class="${x[0] ? 'err' : ''}">${esc(x[1])}</p>`).join('') : '<p class="soft">אחרי המילוי יופיעו כאן הבדיקות.</p>'; };
const loadP = () => { const d = store.biz.profile || {}; P.forEach(k => $('p-' + k).value = d[k] ?? ''); pDirty = false; drawP(); };
$('p-month').oninput = () => { const m = num($('p-month').value); if (m) $('p-turnover').value = Math.round(m * 12); };
$('p').oninput = $('rt').oninput = () => { pDirty = true; drawP(); };
$('p').onsubmit = $('rt').onsubmit = async e => { e.preventDefault(); const d = prof(); pDirty = false; if (await save('biz', 'profile', d)) toast('נשמר', null); else pDirty = true; };
$('pcopy').onclick = () => copy(['פתיחת תיק עוסק מורשה, רופאת שיניים', 'סוג עוסק: יחיד', 'עיסוק: שירותי רפואת שיניים', ...checkP(prof()).map(x => (x[0] ? 'לבדיקה: ' : '') + x[1]), 'עובדת גם כשכירה בשתי מרפאות. אין עובדים.', 'מסמכים: תעודת זהות, אישור חשבון בנק, רישיון לעסוק ברפואת שיניים, הסכם עם המרפאה, טופסי 106.'].join('\n'), 'הועתק. אפשר לקחת לתור.');

/* הכנת חשבונית */
const D = ['party', 'month', 'gross', 'pct', 'lab', 'labmode', 'direct', 'vatmode', 'paid'];
const draft = () => Object.fromEntries(D.map(k => [k, $('d-' + k).value.trim()]));
const calcD = d => {
  const direct = num(d.direct), g = num(d.gross), p = num(d.pct), lab = num(d.lab) || 0;
  let amt;
  if (direct != null) amt = direct;
  else {
    if (g == null || p == null) return null;
    amt = d.labmode === 'before' ? (g - lab) * p / 100 : d.labmode === 'after' ? g * p / 100 - lab : g * p / 100;
  }
  if (!(amt > 0) || (p != null && (p < 0 || p > 100))) return { bad: 'הסכום או האחוז לא תקינים' };
  const r2 = x => Math.round(x * 100) / 100, k = RATES.vat.rate;
  const net = d.vatmode === 'incl' ? r2(amt / (1 + k)) : r2(amt), vat = d.vatmode === 'incl' ? r2(amt - net) : r2(net * k);
  return { net, vat, total: r2(net + vat), alloc: net > Engine.allocLimit(today) };
};
const monthName = m => { if (!m) return ''; const [y, n] = m.split('-').map(Number); return new Date(y, n - 1, 1).toLocaleDateString('he-IL', { month: 'long', year: 'numeric' }); };
const kindD = d => d.paid === 'yes' ? 'חשבונית מס/קבלה' : 'חשבונית עסקה';
const textD = d => { const c = calcD(d); return [`סוג מסמך: ${kindD(d)}`, `לכבוד: ${d.party}`, `תיאור: שירותי רפואת שיניים${d.month ? ', ' + monthName(d.month) : ''}`, `סכום לפני מע״מ: ${plain(c.net)}`, `מע״מ 18%: ${plain(c.vat)}`, `סה״כ: ${plain(c.total)}`, c.alloc && d.paid === 'yes' ? 'נדרש מספר הקצאה' : ''].filter(Boolean).join('\n'); };
const drawD = () => {
  const d = draft(), c = calcD(d);
  $('d-parts').hidden = num(d.direct) != null;
  $('dout').innerHTML = !c ? '<p class="soft">מלאו את ההכנסה והאחוז, או סכום ישיר.</p>' : c.bad ? `<p class="err">${c.bad}</p>` : `<p><strong>${kindD(d)}</strong></p><div class="sum three"><div>לפני מע״מ<b>${money(c.net)}</b></div><div>מע״מ<b>${money(c.vat)}</b></div><div class="key">סה״כ<b>${money(c.total)}</b></div></div>` +
    (d.paid === 'yes' ? (c.alloc ? `<p class="err">הסכום מעל ${plain(Engine.allocLimit(today))} לפני מע״מ. צריך מספר הקצאה, והתוכנה מבקשת אותו בזמן ההפקה.</p>` : '<p>לא נדרש מספר הקצאה.</p>') : '<p>עוד לא התקבל תשלום, ולכן שולחים חשבונית עסקה. אחרי התשלום מפיקים חשבונית מס/קבלה.</p>');
};
$('d').oninput = e => { if (e.target.id === 'd-paid') docK = null; drawD(); drawDoc(); };
$('dcopy').onclick = () => { const d = draft(), c = calcD(d); if (!d.party || !c || c.bad) { $('derr').textContent = 'חסר שם מרפאה או סכום.'; return; } $('derr').textContent = ''; copy(textD(d), 'הפרטים הועתקו. מדביקים בתוכנת החשבוניות.'); };
$('d').onsubmit = async e => {
  e.preventDefault(); const d = draft(), c = calcD(d);
  if (!d.party || !c || c.bad) { $('derr').textContent = 'חסר שם מרפאה או סכום.'; return; }
  $('derr').textContent = '';
  if (await save('drafts', newId(), { ...d, net: c.net, vat: c.vat, at: today })) { ['gross', 'lab', 'direct', 'month'].forEach(k => $('d-' + k).value = ''); drawD(); drawDoc(); toast('נשמר ברשימה להפקה', null); }
};
const drawDrafts = () => {
  const l = Object.entries(store.drafts).sort((a, b) => a[0] < b[0] ? 1 : -1);
  $('parties').innerHTML = [...new Set([...Object.values(store.entries).filter(r => r.type === 'income').map(r => r.party), ...l.map(x => x[1].party)])].map(p => `<option value="${esc(p)}">`).join('');
  if ($('drafts').contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
  $('drafts').innerHTML = l.length ? l.map(([id, d]) => `<li><div><strong>${esc(d.party)}</strong>, ${esc(monthName(d.month) || show(d.at))}<br>${money(d.net)} ועוד מע״מ ${money(d.vat)}<br><span class="soft">${d.paid === 'yes' ? 'להפיק חשבונית מס/קבלה' : 'חשבונית עסקה. מחכים לתשלום'}</span></div>` +
    (d.paid === 'yes' ? `<div class="grid"><label>מספר החשבונית שהופקה<input id="n-${esc(id)}" dir="ltr" autocomplete="off"></label><label>תאריך<input type="date" id="w-${esc(id)}" value="${today}"></label><label>מספר הקצאה<input id="q-${esc(id)}" dir="ltr" autocomplete="off"></label></div>` : '') +
    `<div class="row">${d.paid === 'yes' ? `<button type="button" class="go" data-done="${esc(id)}">הופקה, לרשום בהכנסות</button>` : `<button type="button" class="go" data-paid="${esc(id)}">התקבל תשלום</button>`}<button type="button" data-cp="${esc(id)}">העתקת הפרטים</button><button type="button" data-rd="${esc(id)}">מחיקה</button></div><p class="err" id="x-${esc(id)}" role="alert"></p></li>`).join('') : '<li>אין מסמכים שמחכים.</li>';
};
$('drafts').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset, id = a.done || a.paid || a.cp || a.rd, d = store.drafts[id]; if (!d) return;
  if (a.cp) return copy(textD(d), 'הפרטים הועתקו.');
  if (a.paid) return save('drafts', id, { ...d, paid: 'yes' });
  if (a.rd) { if (await save('drafts', id, null)) toast('נמחק מהרשימה', () => save('drafts', id, d)); return; }
  const r = { type: 'income', date: $('w-' + id).value, party: d.party, doc_no: $('n-' + id).value.trim(), net: d.net, vat: d.vat, allocation_no: $('q-' + id).value.trim(), cat: '', vat_share: '', it_pct: '' };
  const why = !r.doc_no ? 'חסר מספר החשבונית שקיבלתם מהתוכנה' : Engine.check(r); if (why) { $('x-' + id).textContent = why; return; }
  if (await save('entries', id, r) && await save('drafts', id, null)) toast('נרשם בהכנסות', null);
};

/* דיווחים ורווח */
$('ry').innerHTML = [0, 1].map(k => Math.max(2026, now.getFullYear()) + k).map(y => `<option>${y}</option>`).join('');
$('rp').innerHTML = $('period').innerHTML; $('rp').value = $('period').value;
const repPeriod = () => { const [a, b] = $('rp').value.split('|'); return Engine.vat(Object.values(store.entries), a, b); };
const drawRep = () => {
  const v = repPeriod(), adv = num(store.biz.profile?.rate), [a, b] = $('rp').value.split('|');
  $('rvat').innerHTML = `<div class="sum three"><div>עסקאות לפני מע״מ<b>${money(v.sales)}</b></div><div>${v.pay < 0 ? 'מע״מ להחזר' : 'מע״מ לתשלום'}<b>${money(Math.abs(v.pay))}</b></div><div>מקדמה למס הכנסה<b>${adv == null ? 'חסר שיעור' : money(Math.round(v.sales * adv / 100))}</b></div></div>` +
    (v.blocked.length ? `<p class="err">${v.blocked.length} חשבוניות לא נספרו. ${L('#biz-book', 'לתיקון')} לפני הדיווח.</p>` : '') + (v.stale ? '<p class="err">לבדוק ששיעור המע״מ עדיין 18% לפני הדיווח.</p>' : '') + (adv == null ? '<p class="soft">את שיעור המקדמות שקיבלתם ממס הכנסה רושמים בשלב ' + go('o4', 'מס הכנסה') + '.</p>' : '<p class="soft">מהמקדמה מפחיתים מס שהמרפאה ניכתה במקור.</p>');
  const y = +$('ry').value, p = Engine.profit(Object.values(store.entries), y);
  let extra = '';
  if (p.profit > 0) { const by = y in RATES.mandatory_pension ? y : 2026; extra = `<p>פנסיית חובה על הרווח הזה: ${money(Math.round(Engine.pensionMin(by, p.profit)))} לשנה, פחות מה שכבר הופקד דרך המשכורות. תקרת הניכוי לקרן השתלמות אם לא הופקד לקרן מהמשכורות: ${money(Math.round(Engine.hisht(by, p.profit, 0)))}.${by !== y ? ' לפי נתוני 2026.' : ''}</p>`; }
  $('rpl').innerHTML = `<div class="sum three"><div>הכנסות<b>${money(p.inc)}</b></div><div>הוצאות מוכרות<b>${money(p.exp)}</b></div><div class="key">רווח<b>${money(p.profit)}</b></div></div>` + Object.entries(p.cats).sort((m, n) => n[1] - m[1]).map(([k, val]) => `<p class="bar"><span>${CATS[k]?.[0] || 'אחר'}</span><i style="width:${Math.max(2, val / p.exp * 100)}%"></i>${money(Math.round(val))}</p>`).join('') +
    (p.open.length ? `<p class="err">${p.open.length} רשומות לא נכללו כי חסר בהן נתון או האחוז המוכר במס הכנסה.</p>` : '') + extra;
};
$('rp').onchange = $('ry').onchange = drawRep;
$('rmove').onclick = () => {
  const y = +$('ry').value; if (y > 2026) { say('חישוב שנתי ל-' + y + ' ייפתח אחרי שהמדרגות יאומתו.', 1); $('status').scrollIntoView({ block: 'center' }); return; }
  if (dirty) { say('יש שינויים שלא נשמרו בחישוב לפי שנה. שמרו או נקו אותם קודם.', 1); $('status').scrollIntoView({ block: 'center' }); return; }
  const p = Engine.profit(Object.values(store.entries), y); sel = { y, p: 'self' }; loadY(); $('y-business_income').value = p.inc; $('y-business_expenses').value = p.exp; $('ybiz').open = true; dirty = true; drawRes(); location.hash = '#tax-years'; say('ההכנסות וההוצאות הועברו. השלימו את השכר ושמרו.');
};

/* סיכום ועוזר המס */
const summary = () => {
  const y = +$('ry').value, p = Engine.profit(Object.values(store.entries), y), v = repPeriod(), l = [PEOPLE.self + ': רופאת שיניים. שכירה בשתי מרפאות, עצמאית בשלישית.'];
  const o = checkP(store.biz.profile || {}); if (o.length) l.push('', 'פתיחת התיק:', ...o.map(x => '- ' + x[1]));
  const open = STEPS.biz.filter(s => !isDone(s.id)).map(s => s.title); if (open.length) l.push('', 'צעדים שלא הושלמו:', ...open.map(s => '- ' + s));
  const logs = Object.values(STEP).map(s => [s, store.tasks[s.id]?.log?.[0]]).filter(x => x[1]); if (logs.length) l.push('', 'מה תועד:', ...logs.map(([s, e]) => `- ${s.title}: ${e.note || ''} ${e.v ? VERD[e.v.verdict] + '. ' + e.v.summary : ''}`));
  l.push('', `שנת ${y}: הכנסות ${plain(p.inc)}, הוצאות מוכרות ${plain(p.exp)}, רווח ${plain(p.profit)}. ${p.open.length} רשומות לא סווגו.`, `מע״מ לתקופה ${$('rp').selectedOptions[0].textContent}: עסקאות ${plain(v.sales)}, ${v.pay < 0 ? 'להחזר' : 'לתשלום'} ${plain(Math.abs(v.pay))}.`, '', 'הערכות לפי שנה:');
  Object.entries(store.years).sort().forEach(([k, d]) => { const [yy, who] = k.split('-'), r = calc(d, +yy, who); l.push(`- ${yy}, ${PEOPLE[who]}: ${r.stop || verdict(r) + ' ' + plain(Math.abs(r.bal)) + (r.flags.length ? '. ' + r.flags.join('. ') : '')}`); });
  return l.join('\n');
};
$('scopy').onclick = () => copy(summary() + ($('qs').value.trim() ? '\n\nשאלות:\n' + $('qs').value.trim() : ''), 'הסיכום הועתק.');

let busy = null, chat = [];
const drawChat = extra => { $('chat').replaceChildren(...[...chat, ...(extra ? [extra] : [])].map(m => { const d = document.createElement('div'); d.className = m.role; d.textContent = m.content; (m.sources || []).filter(s => /^https:\/\//.test(s.url)).forEach(s => { const a = document.createElement('a'); a.href = s.url; a.textContent = s.title || s.url; d.append(document.createElement('br'), a); }); return d; })); };
$('ask').onsubmit = async e => {
  e.preventDefault(); const q = $('q').value.trim(); if (!q || busy) return;
  if (manual()) return copy(`${summary()}\n\nהשאלה: ${q}`, Platform.local ? 'הועתק. מדביקים בשיחה עם שאלתיאל.' : 'הועתק. מדביקים בשיחה חדשה ב-Claude.');
  const web = $('q-web').checked; $('qerr').textContent = ''; $('q').value = ''; chat.push({ role: 'user', content: q }); busy = new AbortController(); $('qgo').textContent = 'עונה…'; $('qstop').hidden = false; drawChat({ role: 'assistant', content: 'חושב…' });
  try {
    // בחיפוש ברשת נשלחת רק השאלה עצמה, בלי הנתונים ובלי שאר השיחה
    const r = await Platform.ask({ web, signal: busy.signal, messages: web ? [{ role: 'user', content: q }] : chat.slice(-11).map(({ role, content }) => ({ role, content })), context: web ? '' : summary() });
    chat.push({ role: 'assistant', content: r.text + (r.truncated ? '\n(התשובה נקטעה)' : ''), sources: r.sources });
  } catch (x) { chat.pop(); $('q').value = q; $('qerr').textContent = x?.code === 'not_configured' ? 'השאלות עוד לא הופעלו. צריך להגדיר מפתח API, לפי ההוראות בפרויקט.' : x?.code === 'rate_limited' ? 'יש עומס או שהגעתם למגבלת השימוש. נסו מאוחר יותר.' : 'לא התקבלה תשובה. נסו שוב.'; }
  busy = null; $('qgo').textContent = 'שליחה'; $('qstop').hidden = true; drawChat();
};
$('qstop').onclick = () => busy?.abort();
$('eg').onclick = e => { const b = e.target.closest('button'); if (b) { $('q').value = b.textContent; $('q').focus(); } };

/* גיבוי ושחזור */
const savedAt = () => { const x = Platform.saved(); say('הנתונים נשמרים רק בדפדפן הזה. ' + (x ? `גיבוי אחרון: ${show(x)}.` : 'עוד לא הורדתם גיבוי.'), !x || -daysTo(x) > 30); };
if ($('bk-save')) $('bk-save').onclick = () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ format: 'tax-ledger', at: today, data: store }, null, 1)], { type: 'application/json' }));
  a.download = `tax-ledger-${today}.json`; a.click(); if (Platform.local) { Platform.saved(today); savedAt(); } setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
if ($('bk-load')) $('bk-load').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const j = JSON.parse(await f.text()); if (j.format !== 'tax-ledger' || typeof j.data !== 'object') throw 0;
    let n = 0, skip = 0;
    if (Platform.local && Object.values(store).some(c => Object.keys(c).length)) { if (!confirm('להחליף את כל הנתונים שבדפדפן הזה בנתונים מהגיבוי?')) return; for (const c of Object.keys(store)) for (const id of Object.keys(store[c])) if (!await save(c, id, null)) return; }
    for (const c of Object.keys(store)) for (const [id, d] of Object.entries(j.data[c] || {})) {
      if (id in store[c]) { skip++; continue; } // לא דורסים נתון קיים
      if (!await save(c, id, d)) return; n++;
    }
    say(`שוחזרו ${n} רשומות.${skip ? ` ${skip} כבר היו קיימות ולא שונו.` : ''}`);
  } catch { say('הקובץ אינו גיבוי תקין של האתר.', 1); }
};

/* מעבר בין טלפון למסך רחב, גם באמצע עבודה. שדות שהוקלדו לא נבנים מחדש */
const fit = () => {
  document.querySelectorAll('[data-m]').forEach(e => { e.dataset.w ??= e.textContent; e.textContent = phone.matches ? e.dataset.m : e.dataset.w; }); // נוסח קצר לטלפון
  folds();
  const v = document.querySelector('meta[name=viewport]'), c = v.content.replace(',viewport-fit=cover', ''); v.content = c + (phone.matches ? ',viewport-fit=cover' : '');
};
phone.addEventListener('change', () => { fit(); if (track) { drawSub(track); markSub(VIEWS.find(k => !$('v-' + k).hidden)); } drawTasks(); });

/* הפעלה */
const redraw = { entries: () => { drawVat(); drawRep(); drawDrafts(); }, years: () => dirty ? drawYears() : loadY(), tasks: drawTasks, biz: () => { if (!pDirty) loadP(); loadBr(); loadAg(); drawDoc(); drawRep(); drawTasks(); }, drafts: drawDrafts };
const boot = d => {
  const age = -daysTo(RATES.checked);
  $('ver').textContent = `גרסה ${Platform.version}. הכללים נבדקו ב-${show(RATES.checked)}. שנים שלא אומתו לא מחושבות.`;
  if (age > 45) { $('stale').hidden = false; $('stale').textContent = `הכללים לא נבדקו כבר ${age} ימים. לפני דיווח, לאמת שיעורים ומועדים.`; }
  fit(); resetF(); loadY(); loadP();
  if (d?.f) { sel = d.sel; loadY(); Object.assign(typed, d.typed); Object.assign(cur, d.cur); Object.assign(deep, d.deep); drawTasks(); Object.entries(d.f).forEach(([i, v]) => { const e = $(i); if (e) typeof v === 'boolean' ? e.checked = v : e.value = v; }); editing = d.editing; dirty = d.dirty; pDirty = d.pDirty; $('ftitle').textContent = editing ? 'עריכת חשבונית' : 'חשבונית חדשה'; $('fcancel').hidden = !editing; drawRes(); drawP(); }
  if (Platform.local) { document.querySelectorAll('.web').forEach(x => { x.hidden = true; }); $('qgo').textContent = 'העתקה לשאלתיאל'; $('asks').textContent = 'כותבים שאלה ומעתיקים. ההעתקה כוללת את תמצית הנתונים שלכם. מדביקים בפרויקט ״שאלתיאל״ בחשבון Claude שלכם.'; }
  else if (manual()) { document.querySelectorAll('.web').forEach(x => { x.hidden = true; }); $('qgo').textContent = 'העתקה ל-Claude'; $('asks').innerHTML = '<strong>תשובות באתר לא פעילות כרגע.</strong> כותבים שאלה, מעתיקים ומדביקים בשיחה חדשה ב-<a href="https://claude.ai/new" target="_blank" rel="noopener">Claude</a>. ההעתקה כוללת את תמצית הנתונים שלכם.'; }
  kind(); drawVat(); drawTasks(); drawD(); drawDrafts(); drawRep(); route(); start();
};
const start = () => {
  db = Platform.db;
  const wait = new Set(Object.keys(store));
  const timer = setTimeout(() => wait.size && say('הנתונים עדיין לא נטענו. בדקו חיבור ורעננו לפני שמוסיפים.', 1), 10000);
  for (const c of [...wait]) db.collection(c).limit(1000).onSnapshot(s => {
    store[c] = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); wait.delete(c);
    if (!wait.size) { clearTimeout(timer); const t = $('status').textContent; if (t.startsWith('טוען') || t.includes('עדיין לא')) Platform.local ? savedAt() : say('מסונכרן. שניכם רואים אותם נתונים.'); }
    redraw[c]();
  }, () => { clearTimeout(timer); say('אין לכם הרשאה לנתונים, או שהחיבור נותק. התחברו מחדש.', 1); });
};
const hot = Platform.hot; // קיים רק בתוך Claude: שומר טיוטות כשיוצאת גרסה
hot?.snapshot?.(() => ({ f: Object.fromEntries([...document.querySelectorAll('main form input[id],main form select,main textarea,#period')].filter(e => !e.dataset.k && e.type !== 'file').map(e => [e.id, e.type === 'checkbox' ? e.checked : e.value])), sel, editing, dirty, pDirty, typed: (['tax', 'biz'].forEach(drawSteps), typed), cur, deep }));
hot?.ready ? hot.ready(boot) : boot(hot?.data);
