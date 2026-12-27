/* תצוגת המסמך שהמרפאה תקבל. זו דוגמה: המסמך המחייב יוצא מתוכנה רשומה */
const DOCS = { deal: 'חשבונית עסקה', taxr: 'חשבונית מס / קבלה', rec: 'קבלה' }, BR = ['name', 'addr', 'phone', 'mail'];
let docK = null;
const drawDoc = () => {
  const d = draft(), c = calcD(d), live = c && !c.bad, k = docK || (live && d.paid !== 'yes' ? 'deal' : 'taxr'), v = live ? c : { net: 7200, vat: 1296, total: 8496, alloc: true }, br = store.biz.brand || {}, day = show(today), lab = num(d.lab);
  const how = !live ? 'הכנסות מטיפולים 20,000 ₪, פחות מעבדה 2,000 ₪, חלק הרופאה 40%' : num(d.direct) != null ? '' : [`הכנסות מטיפולים ${plain(num(d.gross))}`, d.labmode === 'before' && lab ? `פחות מעבדה ${plain(lab)}` : '', `חלק הרופאה ${num(d.pct)}%`, d.labmode === 'after' && lab ? `פחות מעבדה ${plain(lab)}` : ''].filter(Boolean).join(', ');
  document.querySelectorAll('#dk button').forEach(x => x.setAttribute('aria-pressed', x.dataset.dk === k));
  const row = (a, z, cl = '') => `<div class="${cl}"><span>${a}</span><b>${z}</b></div>`, no = '<bdi dir="ltr">000000000</bdi>';
  $('doc').innerHTML = `<div class="stamp">דוגמה</div><header><div><h4>${esc(br.name || 'ד״ר ' + PEOPLE.self)}</h4><p>רופאת שיניים</p><p>${esc(br.addr || 'כתובת העסק')}</p><p>${esc(br.phone || 'טלפון')} | ${esc(br.mail || 'אימייל')}</p></div><div class="id"><p>עוסק מורשה</p><p>${no}</p></div></header>
<div class="ttl"><h3>${DOCS[k]}</h3><p>מספר <b>${k === 'rec' ? 2001 : 1001}</b></p>${k === 'deal' ? '' : '<p>מקור</p>'}</div>
<div class="meta"><div><span>לכבוד</span><b>${esc(d.party || 'מרפאת שיניים לדוגמה בע״מ')}</b><p>ח.פ. ${no}</p><p>כתובת המרפאה</p></div><div><span>תאריך</span><b>${day}</b>${k === 'taxr' && v.alloc ? `<span>מספר הקצאה</span><b>${no}</b>` : ''}</div></div>` +
    (k === 'rec' ? '' : `<table><thead><tr><th>תיאור</th><th>יחידה</th><th>כמות</th><th>מחיר ליחידה</th><th>סכום</th></tr></thead><tbody><tr><td>שירותי רפואת שיניים${d.month ? ', ' + esc(monthName(d.month)) : live ? '' : ', דצמבר 2026'}${how ? `<small>${esc(how)}</small>` : ''}</td><td>שירות</td><td>1</td><td>${plain(v.net)}</td><td>${plain(v.net)}</td></tr></tbody></table><p class="exv">המחירים בטבלה אינם כוללים מס ערך מוסף.</p><div class="tot">${row('סה״כ לפני מע״מ', plain(v.net))}${row('מס ערך מוסף 18%', plain(v.vat))}${row('סה״כ לתשלום', plain(v.total), 'sum1')}</div>`) +
    (k === 'deal' ? '<div class="pay"><h5>לתשלום</h5><p>בהעברה בנקאית, לפי פרטי החשבון שנמסרו. חשבונית מס / קבלה תישלח אחרי קבלת התשלום.</p></div>'
      : `<div class="pay"><h5>${k === 'rec' ? 'התקבל עבור חשבונית מס 1001' : 'פרטי התשלום'}</h5><table><thead><tr><th>אמצעי תשלום</th><th>תאריך</th><th>סכום</th></tr></thead><tbody><tr><td>העברה בנקאית מחשבון המרפאה</td><td>${day}</td><td>${plain(v.total)}</td></tr></tbody></table>${row('סה״כ התקבל', plain(v.total), 'sum1')}</div>`) +
    '<footer><p class="mm">מסמך ממוחשב</p><p>נחתם בחתימה אלקטרונית מאובטחת</p></footer>';
  $('docn').textContent = live ? 'לפי הסכומים שמילאתם. מספר המסמך, מספר העוסק ומספר ההקצאה מתמלאים בתוכנה בזמן ההפקה.' : 'סכומים לדוגמה. אחרי שתמלאו את הטופס, המסמך יתעדכן לפיו.';
};
const loadBr = () => { if (!$('br').contains(document.activeElement)) BR.forEach(k => $('br-' + k).value = store.biz.brand?.[k] ?? ''); };
$('dk').onclick = e => { const x = e.target.closest('button'); if (x) { docK = x.dataset.dk; drawDoc(); } };
$('br').onsubmit = async e => { e.preventDefault(); if (await save('biz', 'brand', Object.fromEntries(BR.map(k => [k, $('br-' + k).value.trim().slice(0, 80)])))) toast('הפרטים נשמרו', null); };
/* מה החוק דורש: סעיפים 5, 9 ו-18ב להוראות ניהול פנקסים, ו-9א בתקנות מע״מ. נבדק ב-24.12.2026 */
const LAWS = { reg: ['הוראות ניהול פנקסי חשבונות', 'https://www.nevo.co.il/law_html/law01/255_179.htm'], vat: ['תקנות מע״מ, ניהול פנקסים', 'https://www.nevo.co.il/law_html/law01/271_019.htm'], num: ['מספר הקצאה, רשות המסים', 'https://www.gov.il/he/service/request-assignment-number-for-tax-invoice'] };
$('law').innerHTML = [
  ['שם, כתובת, ״עוסק מורשה״ ומספר', 'בראש המסמך. הכתובת חובה, הטלפון והאימייל לא.', 'vat'], ['כותרת ״חשבונית מס״ והמילה ״מקור״', 'ליד מספר המסמך. ״מקור״ רק על העותק של המרפאה.', 'vat'],
  ['תאריך, שם המרפאה וכתובתה', 'מתחת לכותרת.', 'reg'], ['תיאור השירות, יחידה, כמות ומחיר ליחידה', 'בטבלה, בלי שמות מטופלים. כתוב שהמחיר בלי מע״מ.', 'vat'],
  ['סכום לפני מע״מ, המע״מ ושיעורו, וסכום כולל', 'עם המילים ״מס ערך מוסף״ במלואן.', 'vat'], ['מספר הקצאה', 'בחשבונית מס מעל 5,000 ₪ לפני מע״מ, כדי שהמרפאה תוכל לקזז.', 'num'],
  ['בקבלה: מספר עוקב, מי שילם, כמה ועבור מה', 'בפרטי התשלום.', 'reg'], ['״מסמך ממוחשב״ וחתימה אלקטרונית', 'בתחתית, באותיות בולטות. התוכנה חותמת.', 'reg']
].map(([a, z, l]) => `<li><strong>${a}</strong><span>${z} <a href="${LAWS[l][1]}">${LAWS[l][0]}</a></span></li>`).join('');
