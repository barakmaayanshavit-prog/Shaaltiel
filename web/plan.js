/* התמונה המלאה: סדר, זמן, המתנה ומה פתוח עכשיו.
   work = דקות עבודה. wait = ימי המתנה, מ-עד. dep = מה חייב להסתיים קודם. early = מותר להתחיל בזמן שמחכים.
   הערכות מ-27.12.2026, לפי אתרי ייעוץ. הרשויות לא מפרסמות זמן טיפול. */
const PLAN = {
  o8: { work: 10, wait: [0, 0], where: 'כאן באתר', dep: [], before: 'הערכה של ההכנסה, ותלוש אחרון מכל מרפאה', done: 'הפרטים נשמרו' },
  o1: { work: 30, wait: [3, 14], where: 'במייל או ב-WhatsApp', dep: [], before: 'לדעת את האחוז ואת תאריך ההתחלה. מה שלא ידוע נשאר ריק', done: 'יש אישור בכתב על התנאים, ואישור חתום מהמרפאה', late: 'מתקשרים למנהלת המרפאה. בלי האישור החתום קשה להוכיח למע״מ שיש פעילות.' },
  o2: { work: 10, wait: [0, 0], where: 'כאן באתר', dep: [], before: 'כלום. עונים על שאלות קצרות', done: 'מופיעות שלוש המלצות' },
  o9: { work: 25, wait: [0, 3], where: 'אתר הבנק והמגירה בבית', dep: [], before: 'גישה לאתר הבנק', done: 'כל המסמכים בתיקייה אחת', late: 'מורידים את האישור מאתר הבנק, או מבקשים בסניף.' },
  o3: { work: 90, wait: [3, 14], where: 'משרד מע״מ, בתור מראש', dep: ['o8', 'o1', 'o2', 'o9'], before: 'כל המסמכים מהשלב הקודם וטופס 821 חתום', done: 'יש אישור רישום שכתוב בו ״עוסק מורשה״, ופרטי כניסה לדיווח', late: 'מתקשרים ל-*4954 ומבקשים את מצב הבקשה.',
    tip: 'באתר רשות המסים יש שירות מקוון לפתיחת עוסק פטור. הוא לא מתאים כאן, ולא נכנסים דרכו.' },
  o4: { work: 45, wait: [3, 30], where: 'מקוון, באתר רשות המסים', dep: ['o3'], before: 'מספר עוסק ממע״מ, טופסי 106 וטופס 5329 חתום', done: 'הגיע מכתב עם שיעור המקדמות', late: 'מתקשרים ל-*4954 עם מספר הפנייה.' },
  o5: { work: 30, wait: [1, 14], where: 'מקוון, באתר ביטוח לאומי', dep: ['o8', 'o2'], before: 'תאריך התחלה, שעות והכנסה צפויה, וגם טופסי 106 או 12 תלושים', done: 'כתוב ״עובדת עצמאית״, וידוע כמה משלמים בחודש', late: 'מתקשרים ל-*6050.' },
  o6: { work: 40, wait: [0, 7], where: 'מקוון', dep: [], before: 'תלוש אחרון מכל מרפאה', done: 'האישור אצל חשבות השכר של כל מרפאה', late: 'בודקים בתלוש הבא אם הניכוי השתנה.' },
  o7: { work: 75, wait: [1, 5], where: 'מקוון, ומכתב אחד בדואר רשום', dep: ['o3'], early: true, before: 'מספר עוסק. לבחור תוכנה אפשר כבר לפני', done: 'התוכנה רשומה ומחוברת, המרפאה הסכימה בכתב והמכתב נשלח', late: 'בודקים שיש הסכמה בכתב מהמרפאה ואישור משלוח מהדואר.' },
  o10: { work: 30, wait: [0, 0], where: 'בתוכנה, ואז כאן', dep: ['o3', 'o7'], before: 'דוח הטיפולים של החודש מהמרפאה', done: 'החשבונית אצל המרפאה ורשומה כאן בהכנסות' } };
const PHASES = [
  ['לפני שפותחים', ['o8', 'o1', 'o2', 'o9'], 'כל מה שהמשרדים יבקשו, מוכן בתיקייה אחת.'],
  ['נרשמים בשלוש הרשויות', ['o3', 'o4', 'o5'], 'העסק רשום. מהרישום במע״מ מותר להתחיל לעבוד כעצמאית.'],
  ['מתארגנים לתשלום הראשון', ['o6', 'o7'], 'אפשר להוציא חשבונית תקינה.'],
  ['החשבונית הראשונה', ['o10'], 'קיבלתם תשלום, וההכנסה רשומה לדיווח.']];

const waiting = id => !isDone(id) && store.tasks[id]?.wait || null;
const openActs = id => isDone(id) || id === 'o8' && store.biz.profile?.start && store.biz.profile?.turnover || id === 'o2' && !walk('o2').next ? [] : ACT[id].map((a, n) => [a, n]).filter(([a, n]) => !a[4] && !did(id, n));
const minsLeft = id => { if (isDone(id)) return 0; if (waiting(id)) return 10; const all = ACT[id].filter(a => !a[4]).length; return all ? Math.max(5, PLAN[id].work * openActs(id).length / all) : PLAN[id].work; };
const depsOf = id => PLAN[id].dep.filter(x => !isDone(x));
const canStart = id => !isDone(id) && !waiting(id) && depsOf(id).every(x => PLAN[id].early && waiting(x));
const waitLeft = id => { const [a, b] = PLAN[id].wait, w = waiting(id); if (!w) return [a, b + 1]; const p = -daysTo(w); if (p > b) return [1, 7]; return [Math.max(0, a - p), Math.max(1, b + 1 - p)]; };
// המסלול הארוך ביותר עד ששלב מסתיים, בימים
const reach = (id, k) => isDone(id) ? 0 : Math.max(0, ...PLAN[id].dep.map(x => reach(x, k))) + waitLeft(id)[k];
const dur = m => { if (m < 55) return `${Math.max(5, Math.round(m / 5) * 5)} דקות`; const h = Math.round(m / 30) / 2, f = Math.floor(h); return (f === 1 ? 'שעה' : f === 2 ? 'שעתיים' : f + ' שעות') + (h > f ? ' וחצי' : ''); };
const span = (a, b) => { if (b <= 1) return 'בלי המתנה'; const wk = n => n === 1 ? 'שבוע' : n === 2 ? 'שבועיים' : n + ' שבועות'; if (b <= 15) return a < 1 ? `עד ${b} ימים` : `${a} עד ${b} ימים`; const x = Math.floor(a / 7), y = Math.ceil(b / 7); return x < 1 ? `${a || 1} ימים עד ${wk(y)}` : x === y ? wk(y) : `${wk(x)} עד ${wk(y)}`; };
const plus = n => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n); return iso(d); };
const day = s => `<bdi class="n">${show(s)}</bdi>`;
const bizLeft = () => { const l = STEPS.biz.filter(s => !isDone(s.id)); return { l, mins: l.reduce((a, s) => a + minsLeft(s.id), 0) }; };
const nextStep = () => STEPS.biz.find(s => canStart(s.id));
const nextAct = id => openActs(id)[0]?.[0][1];
const wText = id => { const [a, b] = PLAN[id].wait; return b ? span(a, b) : 'אין'; };

/* בראש כל שלב: כמה זמן, איפה, מה צריך, ואיך יודעים שסיימתם */
const factsHtml = id => {
  const p = PLAN[id]; if (!p) return ''; const w = waiting(id), dep = depsOf(id), end = w && plus(waitLeft(id)[1] - 1), late = w && -daysTo(w) > p.wait[1];
  return (w ? `<div class="wt ${late ? 'late' : ''}"><p><strong>שלחתם ב-${day(w)}, ומחכים לתשובה.</strong> ${late ? `עבר הזמן הרגיל. ${p.late || ''}` : `בדרך כלל עד ${day(end)}. בינתיים אפשר להמשיך לשלבים אחרים.`}</p><div class="row"><button type="button" data-hm="1">לתמונה המלאה</button><button type="button" class="lnk" data-wt="${id}">ביטול ההמתנה</button></div></div>` : '') +
    (!isDone(id) && dep.length ? `<div class="wt"><p><strong>${p.early ? 'אפשר להתחיל, אבל כדי לסיים צריך קודם:' : 'קודם צריך לסיים:'}</strong> ${dep.map(x => go(x, noTags(STEP[x].title)) + (waiting(x) ? ' (מחכה לתשובה)' : '')).join(', ')}</p></div>` : '') +
    (phone.matches ? `<details class="fxd" id="fx-${id}"><summary><span>בערך ${dur(p.work)}, ${p.wait[1] ? `והמתנה ${wText(id)}` : 'בלי המתנה'}</span><u>פרטים</u></summary>` : '') + `<dl class="fx"><div><dt>זמן עבודה</dt><dd>בערך ${dur(p.work)}</dd></div><div><dt>המתנה לתשובה</dt><dd>${wText(id)}</dd></div><div><dt>איפה</dt><dd>${p.where}</dd></div><div><dt>מה צריך להכין</dt><dd>${p.before}</dd></div><div class="w2"><dt>סיימתם כש</dt><dd>${p.done}</dd></div></dl>` + (phone.matches ? '</details>' : '') + (p.tip ? `<p class="tip"><strong>שימו לב:</strong> ${p.tip}</p>` : '');
};

/* שאלות שכל מי שמתחיל שואל */
const FAQ = () => [
  ['אפשר לעשות הכול אונליין?', `כמעט. <ul><li><strong>מהבית:</strong> ההסכם, המסמכים, מס הכנסה, ביטוח לאומי, תיאום המס והתוכנה.</li><li><strong>במשרד:</strong> פתיחת התיק במע״מ. הדף הרשמי מתאר הגשה במשרד, בתור מראש, או דרך מייצג. יש אתרים פרטיים שכותבים שאפשר גם מקוון. לא מצאנו לזה אישור רשמי, ולכן שואלים ב-*4954 לפני שקובעים תור. ${go('o3', 'לנוסח השאלה')}</li><li><strong>בדואר:</strong> מכתב רשום אחד לפקיד השומה, לפני החשבונית הדיגיטלית הראשונה.</li></ul>`],
  ['כמה זה עולה?', `הרישום בשלוש הרשויות בחינם. תוכנת חשבוניות עולה מ-0 עד כמה עשרות שקלים בחודש. אחרי הפתיחה משלמים ביטוח לאומי ומקדמות מס לפי ההכנסה. את הסכום המשוער לביטוח לאומי רואים ב${go('o8', 'פרטי העסק')}.`],
  ['ממתי מותר להתחיל לעבוד כעצמאית?', 'אחרי שיש אישור רישום ממע״מ. לביטוח לאומי מודיעים מיד עם תחילת העבודה, ורצוי לפני. לא מתחילים לעבוד או לגבות מע״מ לפני הרישום.'],
  ['ואם התאריך משתנה?', `מעדכנים ב${go('o8', 'פרטי העסק')}, וכל הטפסים והנוסחים כאן מתעדכנים. אם טופס כבר הוגש, מודיעים גם לרשות.`],
  ['אפשר להשתמש בחשבונית שעיצבנו כאן?', `לחישוב ולבדיקה, כן. למרפאה שולחים מסמך מתוכנה שרשומה ברשות המסים, או מפנקס מודפס. התוכנה מוסיפה חתימה ומספר הקצאה. ${go('o7', 'לבחירת תוכנה')}`],
  ['חייבים רואה חשבון או יועץ מס?', 'לא. מותר לפתוח, לדווח ולהגיש לבד. באתר כתוב במפורש מתי כדאי לשקול ייעוץ.'],
  ['כמה עבודה יש אחרי הפתיחה?', 'לפי הערכה: כמה דקות לכל חשבונית, בערך חצי שעה בחודש לרישום הוצאות, ושעה פעם בחודשיים לדיווח. פעם בשנה מגישים דוח שנתי.']];

const status = id => isDone(id) ? ['ok', 'הושלם'] : waiting(id) ? ['wait', `מחכה לתשובה מ-${show(waiting(id))}`] : canStart(id) ? ['now', ACT[id].some((_, n) => did(id, n)) ? 'באמצע' : 'אפשר להתחיל'] : ['', `אחרי: ${noTags(STEP[depsOf(id)[0]].title)}`];
const datesHtml = () => {
  if (isDone('o3') && isDone('o7')) return '';
  const a = k => reach('o3', k), b = k => Math.max(reach('o7', k), reach('o5', k)), s = store.biz.profile?.start, d = s && daysTo(s);
  let t = '';
  if (!isDone('o3')) {
    if (s && d >= 0) t = d >= a(1) ? `<p>תכננתם להתחיל ב-${day(s)}. <strong>יש זמן.</strong> כדי להיות בטוחים, מתחילים את התהליך עד ${day(plus(d - a(1)))}.</p>` : d >= a(0) ? `<p class="err">תכננתם להתחיל ב-${day(s)}. זה צפוף, ולכן כדאי להתקדם כבר היום.</p>` : `<p class="err">תכננתם להתחיל ב-${day(s)}, וכנראה לא תספיקו לקבל אישור ממע״מ. דוחים את ההתחלה וב${go('o8', 'פרטי העסק')} מעדכנים את התאריך.</p>`;
    else if (!s) t = `<p>עוד לא קבעתם תאריך התחלה. ${go('o8', 'לקביעת תאריך')}</p>`;
  }
  return `<div class="ds">${isDone('o3') ? '' : `<div><span class="soft">מותר להתחיל לעבוד כעצמאית</span><b>${day(plus(a(0)))} עד ${day(plus(a(1)))}</b></div>`}<div><span class="soft">מוכנים לחשבונית ראשונה</span><b>${day(plus(b(0)))} עד ${day(plus(b(1)))}</b></div></div><p class="soft">אם מתקדמים בלי הפסקות. זו הערכה לפי אתרי ייעוץ, כי הרשויות לא מפרסמות זמן טיפול.</p>${t}`;
};
let phaseAt = null;
const drawHome = () => {
  const { l, mins } = bizLeft(), n = nextStep(), w = STEPS.biz.filter(s => waiting(s.id)), others = STEPS.biz.filter(s => canStart(s.id) && s !== n), fresh = l.length === STEPS.biz.length && !w.length && !STEPS.biz.some(s => Object.keys(store.tasks[s.id]?.ai || {}).length);
  const box = $('home'), opened = [...box.querySelectorAll('details[open]')].map(x => x.id), f = document.activeElement?.id;
  const intro = fresh ? `<div class="intro"><p>כדי לקבל כסף מהמרפאה מול חשבונית, צריך עסק רשום. רופאת שיניים לא יכולה להיות עוסק פטור, ולכן פותחים עוסק מורשה גם בהיקף קטן.</p><p>העבודה כשכירה נמשכת כרגיל. נרשמים בשלוש רשויות, בוחרים תוכנת חשבוניות ומוציאים חשבונית. אחר כך מדווחים, בדרך כלל פעם בחודשיים.</p></div>` : '';
  const open = `<section class="nx"><p class="soft">הפתיחה הושלמה</p><h3>העסק פתוח ופועל</h3><p>מכאן יש רק מה שחוזר על עצמו:</p><ol class="rt"><li><strong>אחרי כל תשלום</strong> מוציאים חשבונית ורושמים אותה. ${go('biz-invoices', 'לחשבוניות')}</li><li><strong>כל חודש</strong> רושמים הוצאות ומשלמים ביטוח לאומי. ${go('biz-book', 'להכנסות והוצאות')}</li><li><strong>כל תקופה</strong> מדווחים ומשלמים מע״מ ומקדמת מס. ${go('biz-reports', 'לסגירת תקופה')}</li><li><strong>פעם בשנה</strong> תיאום מס בינואר, דוח שנתי, והפקדה לפנסיה עד סוף דצמבר.</li></ol><h4>המועדים הקרובים</h4><ul class="dl">${dl.filter(d => d[0] === 'biz' && d[1] >= today && mine(d)).sort((x, y) => x[1] < y[1] ? -1 : 1).slice(0, 3).map(d => `<li><b class="n">${show(d[1])}</b><strong>${d[2]}</strong></li>`).join('')}</ul></section>`;
  const next = `<section class="nx"><p class="soft">${n ? 'הדבר הבא שלך' : 'עכשיו רק מחכים'}</p><h3>${n ? noTags(n.title) : 'אין מה לעשות כרגע'}</h3>${n ? `<p>${nextAct(n.id) ? `מתחילים ב: ${nextAct(n.id)}.` : n.goal}</p><p class="soft">בערך ${dur(minsLeft(n.id))}. ${PLAN[n.id].where}.</p><button type="button" class="go" id="hm-go" data-to="${n.id}">${fresh ? 'מתחילים' : 'להמשיך מכאן'}</button>` : '<p>כל מה שאפשר לעשות נעשה. כשמגיעה תשובה, פותחים את השלב ומסמנים שסיימתם.</p>'}${others.length ? `<p class="soft">אפשר גם במקביל: ${others.slice(0, 3).map(s => go(s.id, noTags(s.title))).join(', ')}</p>` : ''}</section>`;
  const dates = datesHtml(), rest = `<p>${l.length} מתוך ${STEPS.biz.length} שלבים. אפשר לעצור בכל רגע ולחזור.</p>`;
  const waits = (w.length ? `<section class="wl"><h3>מחכים לתשובה</h3><ul>${w.map(s => { const late = -daysTo(waiting(s.id)) > PLAN[s.id].wait[1]; return `<li><button type="button" class="lnk" data-to="${s.id}">${noTags(s.title)}</button><span class="${late ? 'err' : 'soft'}">${late ? `עבר הזמן הרגיל. ${PLAN[s.id].late || ''}` : `נשלח ב-${show(waiting(s.id))}. בדרך כלל עד ${show(plus(waitLeft(s.id)[1] - 1))}`}</span></li>`; }).join('')}</ul></section>` : '');
  // בטלפון כל פאזה מקופלת, ופתוחה רק הנוכחית. מה שפתחתם או סגרתם נשאר עד שהפאזה מתחלפת
  const m = phone.matches, at = PHASES.findIndex(([, ids]) => ids.includes(n?.id || w[0]?.id)), kept = $('ph-0') && phaseAt === at; phaseAt = at;
  const way = `<h3>כל הדרך, מההתחלה ועד החשבונית הראשונה</h3><ol class="ph">${PHASES.map(([t, ids, end], k) => { const d = ids.filter(isDone).length, head = `<h4><i>${k + 1}</i>${t}<span class="soft">${d} מתוך ${ids.length}</span></h4>`; return `<li class="${d === ids.length ? 'fin' : ''}">${m ? `<details id="ph-${k}" ${!kept && k === at ? 'open' : ''}><summary>${head}</summary>` : head}<ul>${ids.map(i => { const [c, x] = status(i); return `<li><button type="button" id="hm-${i}" data-to="${i}" class="${c}"><span class="a"><strong>${noTags(STEP[i].title)}</strong><small>${KIND[NEED[i][0]]}</small></span><span class="b">${dur(PLAN[i].work)}${PLAN[i].wait[1] ? `<small>ועוד ${span(...PLAN[i].wait)} המתנה</small>` : ''}</span><span class="c">${PLAN[i].where}</span><span class="d ${c}">${x}</span></button></li>`; }).join('')}</ul><p class="soft">בסוף: ${end}</p>${m ? '</details>' : ''}</li>`; }).join('')}</ol>
`;
  const faq = `<div class="fq">${FAQ().map(([q, a], k) => `<details class="acc" id="fq-${k}"><summary>${q}</summary><div class="fa">${a}</div></details>`).join('')}</div>`;
  const tight = dates.match(/<p class="err">.*?<\/p>/)?.[0] || ''; // אזהרת לוח זמנים לא מתקפלת
  box.innerHTML = m ? (l.length ? next + tight : open) + waits + (l.length ? `<details class="acc" id="hm-lf"><summary>נשארו ${l.length} מתוך ${STEPS.biz.length} שלבים, בערך ${dur(mins)}</summary><div class="lf"><p>אפשר לעצור בכל רגע ולחזור.</p>${dates.replace(tight, '')}</div></details>` : '') + way +
      `<details class="acc" id="hm-fq"><summary>שאלות שכולם שואלים</summary>${faq}</details>` + (intro ? `<details class="acc" id="hm-in"><summary>למה פותחים עוסק מורשה?</summary>${intro}</details>` : '')
    : intro + (l.length ? `<div class="hg">${next}
<section class="lf"><p class="soft">כמה נשאר</p><h3>בערך ${dur(mins)} עבודה</h3>${rest}${dates}</section></div>` : open) + waits + way + `<h3>שאלות שכולם שואלים</h3>` + faq;
  opened.forEach(x => { if ($(x)) $(x).open = true; }); if (f && $(f) && box.contains($(f))) $(f).focus({ preventScroll: true });
  const r = -(-daysTo('2026-12-31')), late = r >= 0 && r <= 30 && !isDone('r5');
  $('go-tax-b').hidden = !late; $('go-tax-b').textContent = r === 0 ? 'היום' : r === 1 ? 'יום אחד' : r + ' ימים';
  $('st-biz').innerHTML = (l.length ? `<span class="mb prog"><i style="width:${(1 - l.length / STEPS.biz.length) * 100}%"></i></span>` : '') + (l.length ? `${fresh ? 'עוד לא התחלתם.' : `נשארו ${l.length} שלבים.`} בערך ${dur(mins)} עבודה.` : 'העסק פתוח. חשבוניות, הוצאות ודיווחים.');
  $('st-tax').innerHTML = late ? `<strong>דחוף: ${r === 0 ? 'היום היום האחרון' : r === 1 ? 'נשאר יום אחד' : `נשארו ${r} ימים`} לבקש החזר על 2020.</strong>` : `${STEPS.tax.filter(s => isDone(s.id)).length} מתוך ${STEPS.tax.length} שלבים הושלמו.`;
  $('go-tax-s').textContent = late ? `${r === 0 ? 'היום אחרון' : r === 1 ? 'יום אחד' : r + ' ימים'} ל-2020` : 'החזרים של שנינו';
};
/* הכותרת: במסך הבית מה נשאר, בעמודי עבודה רק השם */
const drawHead = () => {
  const v = VIEWS.find(k => !$('v-' + k).hidden) || '', biz = track === 'biz', left = biz ? bizLeft().l.length : 0;
  document.body.classList.toggle('sm', !track || !['biz-home', 'tax-steps'].includes(v));
  document.body.classList.toggle('ns', biz && left > 0);
  if (track && biz && left) { $('days').textContent = left; $('what').textContent = `${left === 1 ? 'שלב אחד' : 'שלבים'} עד שהעסק מוכן לעבודה`; if (left === 1) $('days').textContent = 1; }
  else if (track) drawDeadlines(track);
  drawTag(); dock();
};
/* סיום שלב: קודם מראים מה עוד פתוח */
const sure = {};
const footHtml = (t, id) => {
  const l = STEPS[t], n = l.indexOf(STEP[id]), d = isDone(id), nx = l[n + 1], left = openActs(id), w = PLAN[id] && !d && !waiting(id) && PLAN[id].wait[1] > 0;
  if (sure[id] && !d && left.length) return `<div class="wt" id="sure-${id}" tabindex="-1"><p><strong>${left.length === 1 ? 'משימה אחת עוד לא סומנה:' : `${left.length} משימות עוד לא סומנו:`}</strong></p><ul>${left.map(([a]) => `<li>${a[1]}</li>`).join('')}</ul><div class="row"><button type="button" class="go" data-dn="${id}">הכול נעשה, לסיים</button><button type="button" data-ns="${id}">עוד לא, לחזור לשלב</button></div></div>`;
  if (phone.matches) return `${w ? `<button type="button" class="snt" data-wt="${id}">שלחתי, מחכה לתשובה</button>` : ''}<div class="foot fb">${n ? `<button type="button" data-to="${l[n - 1].id}">הקודם</button>` : '<span></span>'}${d ? `<button type="button" class="dn" data-dn="${id}"><strong>הושלם</strong><small>ביטול הסימון</small></button>` : `<button type="button" class="go" data-dn="${id}">סיימתי</button>`}${nx ? `<button type="button" class="${d ? 'go' : ''}" data-to="${nx.id}">הבא</button>` : '<span></span>'}</div>`;
  return `<div class="foot">${n ? `<button type="button" data-to="${l[n - 1].id}">הקודם</button>` : '<span></span>'}<span class="row">${d ? `<button type="button" class="lnk" data-dn="${id}">ביטול הסימון</button>${nx ? `<button type="button" class="go" data-to="${nx.id}">לשלב הבא</button>` : ''}` : `${nx ? `<button type="button" class="lnk" data-to="${nx.id}">דילוג</button>` : ''}${w ? `<button type="button" data-wt="${id}">שלחתי, מחכה לתשובה</button>` : ''}<button type="button" class="go" data-dn="${id}">סיימתי${nx ? ', לשלב הבא' : ''}</button>`}</span></div>`;
};
const toHome = () => { location.hash = '#biz-home'; setTimeout(() => scrollTo(0, 0), 30); };
document.addEventListener('click', async e => {
  const d = e.target.closest?.('button')?.dataset; if (!d) return;
  if (d.hm) toHome();
  if (d.ns) { delete sure[d.ns]; drawTasks(); }
  if (d.wt) { const id = d.wt, x = { done: false, ...(store.tasks[id] || {}) }, was = !!waiting(id); if (was) delete x.wait; else x.wait = today; if (await save('tasks', id, x) && !was) { toHome(); toast('נרשם שמחכים לתשובה. כאן רואים מה אפשר לעשות בינתיים.', null); } }
});
