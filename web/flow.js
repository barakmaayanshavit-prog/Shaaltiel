/* מסך השלבים: רשימה בצד, שלב אחד פתוח. בטלפון: רשימה, ואז מסך שלב עם חזרה */
const VERD = { ok: 'נראה תקין', answer: 'תשובה', problem: 'יש מה לתקן', unclear: 'חסר מידע' };
const cur = { tax: null, biz: null }, deep = { tax: false, biz: false }, picked = {}, working = {}, errS = {}, typed = {};
const isDone = id => !!store.tasks[id]?.done;
const pick = t => cur[t] || (STEPS[t].find(s => !isDone(s.id)) || STEPS[t][0]).id;
const trackOf = id => STEPS.tax.includes(STEP[id]) ? 'tax' : 'biz';
const logHtml = id => (store.tasks[id]?.log || []).map((e, n) => {
  const h = `<span><strong>${e.v ? VERD[e.v.verdict] || '' : 'הערה'}</strong> <span class="soft">${esc(show(e.at))}${e.files?.length ? ', ' + esc(e.files.join(', ')) : ''}</span></span>`;
  const body = (e.note ? `<p class="nt">${esc(e.note)}</p>` : '') + (e.v ? `<p>${esc(e.v.summary)}</p>${e.v.issues.length ? `<ul>${e.v.issues.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${e.v.next ? `<p><strong>עכשיו:</strong> ${esc(e.v.next)}</p>` : ''}` : '');
  return n ? `<details class="lg"><summary>${h}</summary>${body}</details>` : `<div class="lg ${e.v ? esc(e.v.verdict) : ''}">${h}${body}</div>`;
}).join('');
const evidence = s => { const id = s.id, w = working[id], loc = manual(), off = loc && !Platform.local; return `<details class="acc ev" id="ev-${id}" ${logHtml(id) || w || errS[id] || typed['t-' + id] || picked[id]?.length ? 'open' : ''}><summary>יש שאלה, או רוצים ששאלתיאל יבדוק מסמך?</summary><p>אפשר לשאול, או להראות: ${s.need}. לפני העלאה מסתירים תעודת זהות ומספר חשבון.</p>
${off ? '<p><strong>הבדיקה באתר לא פעילה כרגע.</strong> מעתיקים כאן, מדביקים בשיחה חדשה ב-<a href="https://claude.ai/new" target="_blank" rel="noopener">Claude</a> ומצרפים שם את הקובץ.</p>' : ''}
<label for="t-${id}">השאלה, או מה עשיתם</label><textarea id="t-${id}"></textarea>
<div class="row">${loc ? `<button type="button" class="go" data-cq="${id}">${off ? 'העתקה לבדיקה ב-Claude' : 'העתקת השאלה לשאלתיאל'}</button>` : `<label class="up">צירוף קובץ<input type="file" id="u-${id}" data-up="${id}" accept="image/jpeg,image/png,image/webp,application/pdf" multiple></label><button type="button" class="go" data-rv="${id}" ${w ? 'disabled' : ''}>${w ? 'בודק…' : 'שליחה לשאלתיאל'}</button>`}<button type="button" class="lnk" data-nt="${id}" ${w ? 'disabled' : ''}>שמירת הערה בלי בדיקה</button></div>
${picked[id]?.length ? `<p>מצורף: ${esc(picked[id].map(x => x.name).join(', '))} <button type="button" class="lnk" data-uf="${id}">הסרה</button></p>` : ''}<p class="err" role="alert">${esc(errS[id] || '')}</p>${logHtml(id)}<p class="soft">${off ? 'ההעתקה כוללת את השאלה ואת תמצית הנתונים. את עיקר התשובה אפשר לשמור כאן כהערה.' : loc ? 'מדביקים בשיחה בפרויקט ״שאלתיאל״ בחשבון Claude שלכם, ומצרפים שם את הקובץ. את עיקר התשובה אפשר לשמור כאן כהערה.' : 'הקובץ נשלח לשירות AI לצורך הבדיקה ולא נשמר באתר. נשמרות ההערה והתוצאה.'}</p></details>`; };
/* חייבים או לא: תווית, הסבר, ושאלות כן/לא שקובעות אם השלב נוגע לכם */
const needA = id => { const q = NEED[id][2], a = store.tasks[id]?.a || {}; return Object.fromEntries((q || []).map((x, n) => [n, x[2] ? x[2]() : a[n]])); };
const needHtml = id => {
  const [k, why, qs, none] = NEED[id], a = needA(id), top = `<p><strong class="kd ${k}">${KIND[k]}</strong> ${why}</p>`; if (!qs) return `<div class="need">${top}</div>`;
  const ask = qs.map((q, n) => [q, n]).filter(([q, n]) => !q[2] && !a[n]), known = qs.map((q, n) => [q, n]).filter(([q]) => q[2]), all = !ask.length && known.every(([, n]) => a[n]), yes = qs.map((q, n) => [q, n]).filter(([, n]) => a[n] === 'y');
  const body = ask.length === 1 && qs.length - known.length === 1 ? `<h4 tabindex="-1" id="nq-${id}">${ask[0][0][0]}</h4><div class="row">${[['y', 'כן'], ['n', 'לא']].map(([v, l]) => `<button type="button" id="yn-${id}-${ask[0][1]}-${v}" data-qa="${id}" data-qn="${ask[0][1]}" data-qv="${v}">${l}</button>`).join('')}</div>`
    : ask.length ? `<h4 tabindex="-1" id="nq-${id}">מסמנים רק מה שנכון לכם</h4>${multiHtml(id + '.need', ask.map(([q, n]) => [String(n), q[0].replace('?', '')]))}`
    : `<div tabindex="-1" id="nq-${id}" class="vd">${known.filter(([, n]) => !a[n]).map(([q]) => `<p>${q[3]}</p>`).join('')}${all && !yes.length ? `<p><strong>${none ? 'אין כאן מה לברר.' : 'השלב הזה לא נוגע לכם.'}</strong> ${none || 'אפשר לעבור הלאה.'}</p>` : ''}${yes.length ? `<ul>${yes.map(([q]) => `<li><strong>${q[0].replace('?', '')}.</strong> ${q[1]}</li>`).join('')}</ul>` : ''}${qs.length > known.length ? `<button type="button" class="lnk" data-nx="${id}">שינוי תשובה</button>` : ''}</div>`;
  return `<div class="need">${top}${body}</div>`;
};
const answers = id => { const q = NEED[id][2], a = needA(id); return q ? q.map((x, n) => a[n] ? `${x[0]} ${a[n] === 'y' ? 'כן' : 'לא'}` : '').filter(Boolean).join('\n') : ''; };
const skipped = id => { const q = NEED[id][2], a = needA(id); return !!q && q.every((_, n) => a[n] === 'n'); };
const linksHtml = s => `<details class="acc" id="lk-${s.id}"><summary>קישורים רשמיים</summary><div class="row">${s.links.map(x => `<a class="btn" href="${x[1]}">${x[0]}</a>`).join('')}</div></details>`;
const stepHtml = (t, s) => {
  const id = s.id, l = STEPS[t], n = l.indexOf(s), d = isDone(id), m = phone.matches;
  return (m ? '' : `<button type="button" class="back" data-back="${t}">כל השלבים</button><p class="soft">שלב ${n + 1} מתוך ${l.length}${d ? ', הושלם' : ''}</p>`) + `<h3 tabindex="-1" id="h-${t}">${s.title}</h3><p class="goal">${s.goal}</p>` + needHtml(id) + factsHtml(id) + (id === 'o10' ? '' : decideHtml(id)) +
    (s.links && t === 'tax' && !m ? `<div class="row">${s.links.map((x, k) => `<a class="btn ${k ? '' : 'pri'}" href="${x[1]}">${x[0]}</a>`).join('')}</div>` : '') +
    (s.form && s.form !== 'rt' && (s.form !== 'ag' || walk(id).w.has === 'n') ? `<div data-slot="${s.form}"></div>` : '') + (s.extra ? s.extra() : '') + actList(id) + (id === 'o10' ? decideHtml(id) : '') + (s.form === 'rt' ? '<div data-slot="rt"></div>' : '') +
    (s.fields ? `<details class="acc" id="a-${id}"><summary>מה כותבים בכל שדה בטופס</summary><dl>${s.fields().map(r => `<div><dt>${r[0]}</dt><dd>${esc(r[1]).replace(MISS, go('o8', 'להשלמה בפרטי העסק'))}</dd></div>`).join('')}</dl><button type="button" data-cf="${id}">העתקת הטבלה</button></details>` : '') +
    (s.links && (m || t === 'biz') ? linksHtml(s) : '') +
    (s.auto ? `<details class="acc" id="au-${id}"><summary>${s.auto[0][0].startsWith('הוראה') ? 'רשות: שעוזר AI בדפדפן ימלא במקומכם' : 'רשות: סיכום מוכן לחוות דעת נוספת'}</summary>${s.auto[0][0].startsWith('הוראה') ? '<p class="soft">רק למי שיש עוזר AI שמחובר לדפדפן, כמו Claude בכרום. מדביקים לו את ההוראה. הוא ממלא, ואתם מתחברים, בודקים ושולחים.</p>' : ''}<div class="row">${s.auto.map((a, k) => `<button type="button" data-au="${id}" data-n1="${k}">${a[0]}</button>`).join('')}</div></details>` : '') +
    (s.check ? evidence(s) : '') +
    footHtml(t, id);
};
const drawSteps = t => {
  const box = $('steps-' + t), l = STEPS[t], id = pick(t), done = l.filter(s => isDone(s.id)).length, f = document.activeElement, fid = box.contains(f) ? f.id : '', pos = f?.tagName === 'TEXTAREA' ? f.selectionStart : null;
  const opened = [...box.querySelectorAll('details[id][open]')].map(x => x.id);
  box.querySelectorAll('textarea[id^="t-"]').forEach(x => { typed[x.id] = x.value; });
  box.querySelectorAll('[data-slot]').forEach(x => $('stash').append(...x.childNodes)); // הטופס עצמו עובר, לא נבנה מחדש
  box.className = 'flow' + (deep[t] ? ' deep' : '');
  box.innerHTML = `<nav class="list" aria-label="שלבים"><p><strong>${done} מתוך ${l.length} הושלמו</strong></p><div class="prog"><i style="width:${done / l.length * 100}%"></i></div><ol>${l.map((s, n) => {
    const v = store.tasks[s.id]?.log?.[0]?.v?.verdict, st = !isDone(s.id) && waiting(s.id) ? 'מחכה לתשובה' : isDone(s.id) ? (skipped(s.id) && NEED[s.id][0] === 'maybe' ? 'לא נוגע לכם' : 'הושלם') : v === 'ok' ? 'נבדק, מחכה לסימון' : v !== 'answer' && VERD[v] || (skipped(s.id) && NEED[s.id][0] === 'maybe' ? 'לא נוגע לכם' : PLAN[s.id] ? `בערך ${dur(PLAN[s.id].work)}` : KIND[NEED[s.id][0]]);
    return `<li><button type="button" data-to="${s.id}" ${s.id === id ? 'aria-current="step"' : ''} class="${isDone(s.id) ? 'done' : ''}"><i aria-hidden="true">${isDone(s.id) ? '✓' : n + 1}</i><span>${s.title}${st ? `<small class="${!isDone(s.id) && v === 'problem' ? 'err' : ''}">${st}</small>` : ''}</span></button></li>`; }).join('')}</ol></nav>${phone.matches ? `<div class="pg"><strong>${l.indexOf(STEP[id]) + 1} מתוך ${l.length}</strong><span class="prog" role="img" aria-label="${done} מתוך ${l.length} הושלמו"><i style="width:${done / l.length * 100}%"></i></span><button type="button" class="lnk" data-back="${t}">כל השלבים</button></div>` : ''}<article class="step">${stepHtml(t, STEP[id])}</article>`;
  box.querySelectorAll('[data-slot]').forEach(x => x.append($(x.dataset.slot)));
  box.querySelectorAll('textarea[id^="t-"]').forEach(x => { x.value = typed[x.id] || ''; });
  opened.forEach(x => { if ($(x)) $(x).open = true; });
  if (fid && box.contains($(fid))) { $(fid).focus({ preventScroll: true }); if (pos != null && $(fid).tagName === 'TEXTAREA') $(fid).setSelectionRange(pos, pos); }
  dock();
};
const openStep = id => {
  const t = trackOf(id), h = `#${t}-` + (t === 'tax' ? 'steps' : 'open'); cur[t] = id; deep[t] = true; errS[id] = ''; drawSteps(t);
  if (location.hash !== h) location.hash = h;
  setTimeout(() => { $('steps-' + t).scrollIntoView({ block: 'start' }); $('h-' + t)?.focus({ preventScroll: true }); }, 30);
};
const goTo = to => STEP[to] ? openStep(to) : (location.hash = '#' + to);
const drawTasks = () => {
  drawSteps('tax'); drawSteps('biz'); drawTodo('tax'); drawTodo('biz'); drawHome(); drawHead();
  for (const t of ['tax', 'biz']) $('own-' + t).innerHTML = Object.entries(store.tasks).filter(([, x]) => x.text && (x.track || 'tax') === t).sort((a, b) => a[0] < b[0] ? -1 : 1)
    .map(([id, x]) => `<li><label><input type="checkbox" id="k-${esc(id)}" data-k="${esc(id)}" ${x.done ? 'checked' : ''}><span>${esc(x.text)}</span></label><button type="button" data-del="${esc(id)}" aria-label="מחיקת ${esc(x.text)}">מחיקה</button></li>`).join('');
};
$('main').addEventListener('click', async e => {
  const d = e.target.closest?.('button')?.dataset; if (!d) return;
  if (d.to) openStep(d.to);
  if (d.cq) copy(askText(STEP[d.cq], $('t-' + d.cq).value.trim()), Platform.local ? 'הועתק. מדביקים בשיחה עם שאלתיאל.' : 'הועתק. מדביקים בשיחה חדשה ב-Claude.');
  if (d.go) goTo(d.go);
  if (d.back) { deep[d.back] = false; drawSteps(d.back); $('steps-' + d.back).scrollIntoView({ block: 'start' }); }
  if (d.qa) { const x = store.tasks[d.qa] || {}, a = { ...(x.a || {}) }; a[d.qn] = d.qv; await save('tasks', d.qa, { done: false, ...x, a }); refocus(d.qa); }
  if (d.uf) { delete picked[d.uf]; drawTasks(); }
  if (d.dn) {
    if (pDirty && (d.dn === 'o8' || d.dn === 'o4')) { pDirty = false; if (!await save('biz', 'profile', prof())) { pDirty = true; return; } } // לא מאבדים טופס שלא נשמר
    const id = d.dn, l = STEPS[trackOf(id)], nx = l[l.indexOf(STEP[id]) + 1], was = isDone(id), old = { ...(store.tasks[id] || {}) };
    if (!was && openActs(id).length && !sure[id]) { sure[id] = true; drawTasks(); $('sure-' + id)?.focus({ preventScroll: true }); $('sure-' + id)?.scrollIntoView({ block: 'center' }); return; }
    const ai = { ...(old.ai || {}) }; if (!was) openActs(id).forEach(([, n]) => { ai[n] = true; }); delete sure[id];
    const doc = { ...old, done: !was, ai }; delete doc.wait; if (phone.matches) cur[trackOf(id)] = id; // בטלפון הסימון לא מדפדף: נשארים בכרטיס
    if (await save('tasks', id, doc) && !was) { const more = PLAN[id] && bizLeft(); if (PLAN[id] && !more.l.length) toHome(); else if (phone.matches) $('h-' + trackOf(id))?.focus({ preventScroll: true }); else if (nx) openStep(nx.id); toast(!PLAN[id] ? 'השלב הושלם' : more.l.length ? `השלב הושלם. נשארו בערך ${dur(more.mins)} עבודה.` : 'סיימתם. העסק פתוח.', async () => { await save('tasks', id, { ...old, done: false }); openStep(id); }); }
  }
});
