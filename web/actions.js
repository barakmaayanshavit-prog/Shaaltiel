/* משימות לכל שלב: [מי, מה, איך, מקור או null, רשות].
   self: אתם, איפה שנוח. gov: אתם, אבל רק במערכת או במשרד הרשמי. reg: רק דרך גורם שהחוק מכיר בו. שום משימה לא מחייבת מייצג */
const WHO = { self: ['לבד', 'עושים בעצמכם, איך שנוח לכם.'], gov: ['לבד, מול הרשות', 'ממלאים, חותמים ושולחים בעצמכם, אבל רק דרך האתר, המשרד או הדואר של הרשות. האתר הזה לא מגיש.'], reg: ['דרך גורם אחר', 'צריך לקבל מסמך או שירות ממי שרשאי לתת אותו: בנק, מרפאה, מעסיק או תוכנה רשומה. זה לא יועץ מס.'] };
const N_REG = 'https://www.nevo.co.il/law_html/law01/255_179.htm', AREA = 'https://secapp.taxes.gov.il/sr-ezor-ishi', KZ_BOOK = 'https://www.kolzchut.org.il/he/ניהול_ספרי_החשבונות_של_העסק';
const get106 = y => [
  ['gov', `להוריד טופסי 106 ${y}`, 'נכנסים לאזור האישי, כל אחד בחשבון שלו, ומורידים טופס של כל מעסיק ושנה.', AREA],
  ['reg', 'להשלים טופס שחסר', 'רק המעסיק, גם מעסיק לשעבר, יכול להוציא טופס 106. מבקשים ממנו במייל עם השנה ותעודת הזהות.', null, 1, 'f106'],
  ['self', 'לרשום את הסכומים', `מעתיקים שכר חייב, מס שנוכה והפקדה לפנסיה ל${go('tax-years', 'חישוב לפי שנה')}.`]];
const ACT = {
  t1: [['gov', 'להירשם או להיכנס לאזור האישי', 'כל אחד עם הפרטים שלו. <span class="kp">שומרים את שם המשתמש במקום בטוח, לא באתר הזה.</span>', AREA], ['self', 'לבדוק שרואים טפסים משנים קודמות', 'אם לא רואים, רושמים אילו שנים חסרות.']],
  r1: get106('של 2020'), r2: get106('של 2020'), t2: get106('של 2021 עד 2025'),
  r3: [['gov', 'להוריד אישור שנתי למס הכנסה', 'באתר ביטוח לאומי, לכל שנה שבה קיבלתם תשלום.', 'https://ps.btl.gov.il'], ['self', 'להוסיף לחישוב של אותה שנה', 'התשלום מתווסף לשכר, והמס שירד ממנו מתווסף למס שנוכה.']],
  t3: [['self', 'לסמן מה קרה לכם', 'לכל סימון מופיע מה להביא ומה לרשום.'], ['reg', 'קבלות על תרומות', 'רק אם סימנתם תרומות.', null, 1, 'don'], ['reg', 'אישור על תואר', 'רק אם סימנתם תואר.', null, 1, 'degree'], ['reg', 'אישור תושבות', 'רק אם סימנתם יישוב מזכה.', null, 1, 'town'], ['reg', 'אישור מהקופה', 'רק אם סימנתם הפקדה לפנסיה או משיכת קרן.', null, 1, 'fund']],
  t4: [['self', 'למלא כל שנה ולשמור', `ב${go('tax-years', 'חישוב לפי שנה')}. מתחילים ב-2020.`], ['self', 'להוסיף נקודות זיכוי', 'לפי מה שמצאתם בשלב הקודם.']],
  r4: [['gov', 'להזין את אותם נתונים בסימולטור הרשמי', 'לא צריך להזדהות.', 'https://www.gov.il/he/service/simulator-employee', 1], ['self', 'להשוות את התוצאות', 'עונים על השאלות למעלה. הן מאתרות את הסיבה לפער.', null, 1]],
  t5: [['self', 'לענות על השאלות למעלה', 'פעם אחת, על שניכם ועל כל השנים.']],
  r5: [['reg', 'להוציא אישור ניהול חשבון', 'מאתר הבנק או מהסניף. לשם יגיע ההחזר.', 'https://www.gov.il/he/service/itc135', 0, 'bank'], ['gov', 'להגיש טופס 135 לשנת 2020', 'נשואים באותה שנה מגישים יחד. לפני הנישואין כל אחד מגיש לבד. מצרפים את הטפסים ואת אישור החשבון. <span class="kp">עד 31.12.2026.</span>', 'https://www.gov.il/he/service/itc135', 0, 'refund'], ['self', 'לשמור את אישור ההגשה', 'קובץ או צילום, עם תאריך.']],
  t6: [['gov', 'להגיש בקשה נפרדת לכל שנה', 'מצרפים רק מסמכים של אותה שנה.', 'https://www.gov.il/he/service/itc135', 0, 'refund'], ['self', 'לשמור אישור לכל שנה', 'ורושמים אילו שנים כבר הוגשו.']],
  t7: [['gov', 'לבדוק את מצב הבקשה', 'באזור האישי, פעם בחודש.', AREA], ['gov', 'לענות על מכתב או דרישה', '<span class="kp">עד המועד שרשום במכתב.</span> שאלתיאל מכין טיוטה, ואתם שולחים.', AREA], ['self', 'להשוות את השומה להערכה', 'אם הסכום שונה, מבררים לפני שמוותרים.']],
  t8: [['reg', 'לעדכן טופס 101 אצל כל מעסיק', 'ילדים, תואר ותיאום מס. המעסיק הוא זה שמתקן את השכר.', null, 0, 'f101'], ['self', 'לבדוק בתלוש הבא', 'מספר נקודות הזיכוי השתנה.']],
  o8: [['self', 'למלא את הפרטים ולשמור', 'אחרי השמירה רואים אם משהו דורש בירור.']],
  o1: [['self', 'לשלוח למרפאה את ההודעה עם שני המסמכים', 'עונים על השאלה למעלה, ומקבלים נוסח מוכן. שולחים, ומסמנים למטה שמחכים לתשובה.'], ['self', 'לקבל אישור על התנאים', 'חתימה, או תשובה במייל שכתוב בה ״מאשרים״. לא חייבים עורך דין.'], ['reg', 'לקבל מהמרפאה אישור חתום לפתיחת התיק', 'על נייר מכתבים, עם חותמת. זה המסמך שמראה למע״מ שיש פעילות.', null, 0, 'proof'], ['reg', 'לבדוק ביטוח אחריות מקצועית', '<span class="kp">לפני שמתחילים לטפל.</span> שואלים את חברת הביטוח או הסוכן אם הפוליסה מכסה גם עבודה כעצמאית.', null, 1, 'insure']],
  o2: [['self', 'לענות על השאלות הקצרות', 'מקבלים שלוש המלצות עם נימוק. ההחלטה שלכם.'], ['reg', 'לשאול יועץ מס או רואה חשבון', 'רשות בלבד. שווה לשקול אם ההמלצה הראשונה היא לא ״עצמאית״.', null, 1]],
  o9: [['reg', 'אישור ניהול חשבון או צ׳ק מבוטל', 'מהבנק, על שם בעלת העסק.', 'https://www.gov.il/he/service/vat-821', 0, 'bank'], ['self', 'רישיון לעסוק ברפואת שיניים', 'הרישיון ממשרד הבריאות. צילום מספיק לתיק.'], ['self', 'הסכם עם המרפאה', 'מראה שיש פעילות. שואלים במשרד אם צריך גם מסמך על מקום העבודה.', null, 0, 'proof'], ['self', 'תעודת זהות וספח', '<span class="kp">לא מעלים לכאן.</span>'], ['reg', 'טופסי 106 או 12 תלושים', 'משתי המרפאות שבהן היא שכירה.', null, 0, 'slips']],
  o3: [['gov', 'לקבוע תור במשרד מע״מ', 'קודם שואלים ב-*4954 אם אפשר להגיש מקוון. אם לא, <span class="kp">קובעים תור לפני תאריך תחילת העבודה.</span>', U.turn, 0, 'vat'], ['self', 'למלא ולחתום על טופס 821', 'מה לכתוב בכל שדה מופיע מתחת לרשימה הזו.', U.pdf821], ['gov', 'להגיש את הבקשה', 'מגיעים עם כל המסמכים. מותר להגיש לבד, בלי מייצג.', U.vat], ['self', 'לשמור את אישור הרישום ופרטי הכניסה', 'בודקים שכתוב ״עוסק מורשה״ ושהתאריך נכון.']],
  o4: [['self', 'למלא ולחתום על טופס 5329', 'מה לכתוב בכל שדה מופיע מתחת לרשימה הזו.', U.pdf5329], ['gov', 'להגיש בפנייה מקוונת', 'מצרפים את הטופס, טופסי 106 ואישור המע״מ.', U.ask, 0, 'income'], ['self', 'לרשום את שיעור המקדמות', 'כשמגיע המכתב, בשדה שמתחת לרשימה הזו.']],
  o5: [['gov', 'להגיש טופס 6101', '<span class="kp">רצוי עוד לפני שמתחילים לעבוד, ולכל המאוחר מיד בהתחלה.</span> מסמנים גם שכירה וגם עצמאית. קובץ עד 500KB.', U.btl, 0, 'btl'], ['self', 'לבדוק את הסיווג ואת המקדמות', 'צריך להיות ״עובדת עצמאית״.'], ['gov', 'להסדיר תשלום חודשי', 'באתר ביטוח לאומי או בהוראת קבע.', 'https://ps.btl.gov.il']],
  o6: [['gov', 'לעשות תיאום מס', 'צריך תלוש אחרון מכל מרפאה.', U.coord, 1], ['gov', 'לעשות תיאום דמי ביטוח', 'מול ביטוח לאומי.', 'https://ps.btl.gov.il', 1], ['reg', 'להעביר את האישור לחשבות השכר', 'רק המעסיק יכול לשנות את הניכוי בתלוש.', null, 1, 'coord']],
  o7: [['self', 'לבחור תוכנה', 'עונים על השאלות למעלה לכל תוכנה שבודקים.'], ['reg', 'לוודא שהתוכנה רשומה', 'מחפשים אותה במרשם ובודקים תוקף. <span class="kp">קובץ Word, אקסל או האתר הזה לא מפיקים חשבונית תקפה.</span>', U.reg], ['reg', 'לחבר את התוכנה לרשות המסים', 'כדי שתבקש מספר הקצאה וחתימה לבד.', 'https://www.gov.il/he/service/request-assignment-number-for-tax-invoice'], ['self', 'לקבוע מספר ראשון', 'אחריו המספור רציף, בלי דילוגים.'], ['self', 'לקבל הסכמה בכתב מהמרפאה', '<span class="kp">לפני המסמך הדיגיטלי הראשון.</span> שולחים את הנוסח המוכן ושומרים את התשובה.', N_REG, 0, 'consent'], ['gov', 'להודיע לפקיד השומה בדואר רשום', '<span class="kp">לפני המסמך הדיגיטלי הראשון.</span> ממלאים את הנוסח המוכן, שולחים ושומרים את אישור המשלוח. קודם בודקים אם התוכנה שולחת במקומכם.', N_REG, 0, 'notice'], ['self', 'לסכם איך משלמים', 'אם שלחתם את ההסכם מכאן, זה כבר כתוב בסעיף 5. במסמך דיגיטלי התשלום צריך להגיע בהעברה מחשבון המרפאה, בכרטיס אשראי שלה או בשיק משורטט ״לא סחיר״. <span class="kp">לא במזומן.</span>', N_REG]],
  o10: [['self', 'להכין את הסכומים', `ב${go('biz-invoices', 'חשבוניות וקבלות')}.`], ['reg', 'להפיק בתוכנה הרשומה', 'היא נותנת מספר, מספר הקצאה וחתימה.', U.reg], ['self', 'לענות על שאלות הבדיקה שלמטה', '<span class="kp">שולחים רק אם כתוב ״אפשר לשלוח״.</span>'], ['self', 'לשלוח למרפאה ולרשום את המספר', 'כך ההכנסה נכנסת לדיווח.', null, 0, 'send']]
};
/* חוזר אחרי הפתיחה. לא מסמנים כאן: הסימון הוא לכל תקופה */
const AGAIN = [
  ['reg', 'אחרי כל תשלום: חשבונית מס/קבלה', 'מהתוכנה הרשומה, מיד כשהכסף מגיע.', N_REG],
  ['self', 'כל חודש: לרשום הוצאות', 'שומרים חשבונית מס על שם העסק.'],
  ['gov', 'כל תקופה: דיווח ותשלום מע״מ', '<span class="kp">בדרך כלל פעם בחודשיים, עד ה-15. מדווחים גם אם לא הייתה הכנסה.</span>', 'https://www.gov.il/he/service/reporting-or-payment-of-vat-reports'],
  ['gov', 'כל תקופה: מקדמת מס הכנסה', 'לפי השיעור שנקבע לכם.', AREA],
  ['gov', 'כל חודש: ביטוח לאומי', 'אם ההכנסה השתנתה הרבה, מעדכנים את המקדמות.', 'https://ps.btl.gov.il'],
  ['self', 'כל רבעון: גיבוי', 'בודקים שהתוכנה מגבה, ושומרים עותק במקום אחר.'],
  ['gov', 'כל ינואר: תיאום מס ודמי ביטוח', 'האישור תקף לשנה אחת.', U.coord],
  ['gov', 'כל שנה: דוח שנתי 1301', 'מגישים לבד באתר, או דרך מייצג אם תרצו. במסלול עסק זעיר יש דיווח מקוצר.', 'https://www.gov.il/he/service/reporting-and-payment-2025-annual-tax-report-for-individuals'],
  ['reg', 'עד 31 בדצמבר: פנסיה וקרן השתלמות', 'דרך קופה או חברת ביטוח. בפנסיה משלימים רק מה שחסר אחרי ההפקדות מהמשכורות.', 'https://www.kolzchut.org.il/he/מדריך_לשכירים_שהם_גם_עצמאים'],
  ['self', 'לשמור הכול 7 שנים', 'חשבוניות, קבלות, דיווחים ואישורים.', KZ_BOOK]];

const did = (id, n) => !!store.tasks[id]?.ai?.[n];
/* בטלפון ההסבר מקופל תחת "איך?". מה שמסומן kp (מועד או אזהרה) נשאר גלוי */
const KP = /<span class="kp">.*?<\/span>/g;
const actPhone = ([w, what, how, src, opt, msg], id, n) => {
  const keep = (how.match(KP) || []).join(' '), rest = how.replace(KP, '').trim(), link = src ? ` <a href="${encodeURI(src)}">${src.includes('nevo') ? 'לתקנות' : 'לאתר'}</a>` : '';
  return `<li class="ac">${id ? `<input type="checkbox" id="ac-${id}-${n}" data-ac="${id}" data-an="${n}" ${did(id, n) ? 'checked' : ''}>` : '<i></i>'}<div><p>${id ? `<label for="ac-${id}-${n}">${what}</label>` : `<strong>${what}</strong>`}${opt ? '<span class="soft">רשות</span>' : ''}</p>${keep ? `<p class="keep">${keep}</p>` : ''}<details class="hw" id="ac-h-${id}-${n}"><summary aria-label="איך: ${esc(noTags(what))}">איך?</summary><p class="how"><span class="wh ${w}">${WHO[w][0]}</span> ${rest}${link}</p>${msg ? msgHtml(msg, `ac-msg-${id}-${n}`) : ''}</details></div></li>`;
};
const actHtml = (act, id, n) => phone.matches ? actPhone(act, id, n) : actWide(act.map((x, k) => k === 2 ? x.replace(/<span class="kp">(.*?)<\/span>/g, '$1') : x), id, n);
const actWide = ([w, what, how, src, opt, msg], id, n) => `<li class="ac">${id ? `<input type="checkbox" id="ac-${id}-${n}" data-ac="${id}" data-an="${n}" ${did(id, n) ? 'checked' : ''}>` : '<i></i>'}<div><p>${id ? `<label for="ac-${id}-${n}">${what}</label>` : `<strong>${what}</strong>`}<span class="wh ${w}">${WHO[w][0]}</span>${opt ? '<span class="soft">רשות</span>' : ''}</p><p class="how">${how}${src ? ` <a href="${encodeURI(src)}">${src.includes('nevo') ? 'לתקנות' : 'לאתר'}</a>` : ''}</p>${msg ? msgHtml(msg, `ac-msg-${id}-${n}`) : ''}</div></li>`;
// אישורים להחזר מוצגים רק אחרי שסומנה הסיבה
const needDoc = k => { const w = store.tasks.t3?.w?.all || []; return ({ don: ['don'], degree: ['deg'], town: ['town'], fund: ['pens', 'hish'] })[k]?.some(x => w.includes(x)); };
const actList = id => `<h4>המשימות</h4><ul class="acs">${ACT[id].map((a, n) => id === 't3' && a[5] && !needDoc(a[5]) ? '' : actHtml(a, id, n)).join('')}</ul>`;
/* רשימה אחת לכל המסלול */
const todoF = { tax: 'all', biz: 'all' }, todoL = { tax: false, biz: false };
const todoRows = t => STEPS[t].filter(s => !(skipped(s.id) && NEED[s.id][0] === 'maybe')).map(s => [s, ACT[s.id].map((a, n) => [a, n]).filter(([a, n]) => (!a[4] || !['t3'].includes(s.id) || needDoc(a[5])) && (todoF[t] === 'all' || a[0] === todoF[t]) && (!todoL[t] || !did(s.id, n) && !isDone(s.id)))]).filter(x => x[1].length);
const drawTodo = t => {
  const f = document.activeElement?.id, opened = [...$('todo-' + t).querySelectorAll('details[id][open]')].map(x => x.id), all = STEPS[t].filter(s => !(skipped(s.id) && NEED[s.id][0] === 'maybe')).flatMap(s => ACT[s.id].map((a, n) => [s.id, n, a])).filter(x => !x[2][4]), left = all.filter(([i, n]) => !did(i, n) && !isDone(i)).length;
  const again = AGAIN.filter(a => todoF[t] === 'all' || a[0] === todoF[t]);
  $('todo-' + t).innerHTML = `<p><strong>נשארו ${left} מתוך ${all.length} משימות, בלי אלה שהן רשות.</strong> שום משימה כאן לא מחייבת יועץ מס או רואה חשבון.</p>${phone.matches ? `<details class="acc" id="wh-${t}"><summary>מה אומרת כל תווית</summary>` : ''}<ul class="why">${Object.entries(WHO).map(([k, w]) => `<li><span><span class="wh ${k}">${w[0]}</span></span><span>${w[1]}</span></li>`).join('')}</ul>${phone.matches ? '</details>' : ''}
<div class="row" role="group" aria-label="סינון">${[['all', 'הכול'], ...Object.entries(WHO).map(([k, w]) => [k, w[0]])].map(([k, l]) => `<button type="button" id="tf-${t}-${k}" data-tf="${k}" data-tt="${t}" aria-pressed="${todoF[t] === k}">${l}</button>`).join('')}<label class="row"><input type="checkbox" id="tl-${t}" data-tl="${t}" ${todoL[t] ? 'checked' : ''}>רק מה שנשאר</label><button type="button" class="lnk" data-tc="${t}">העתקת הרשימה</button></div>` +
    todoRows(t).map(([s, l]) => `<h3><button type="button" class="lnk" data-go="${s.id}">${s.title}</button> <span class="soft">${KIND[NEED[s.id][0]]}</span></h3><ul class="acs">${l.map(([a, n]) => actHtml(a, s.id, n).replaceAll('"ac-', '"td-')).join('')}</ul>`).join('') +
    (t === 'biz' && again.length ? `<h3>אחרי הפתיחה, חוזר כל הזמן</h3><ul class="acs">${again.map((a, k) => actHtml(a, '', k)).join('')}</ul>` : '');
  opened.forEach(x => { if ($(x)) $(x).open = true; });
  if (f && $('todo-' + t).contains($(f))) $(f).focus({ preventScroll: true });
};
const noTags = s => s.replace(/<[^>]+>/g, '');
$('main').addEventListener('change', async e => {
  const d = e.target.dataset; if (d.tl) { todoL[d.tl] = e.target.checked; drawTodo(d.tl); }
  if (d.ac) { const x = store.tasks[d.ac] || {}, ai = { ...(x.ai || {}) }; e.target.checked ? ai[d.an] = true : delete ai[d.an]; if (!await save('tasks', d.ac, { done: false, ...x, ai })) e.target.checked = !e.target.checked; }
});
$('main').addEventListener('click', e => {
  const d = e.target.closest?.('button')?.dataset; if (!d) return;
  if (d.tf) { todoF[d.tt] = d.tf; drawTodo(d.tt); }
  if (d.tc) copy(todoRows(d.tc).map(([s, l]) => `${s.title}\n${l.map(([a, n]) => `${did(s.id, n) ? '[x]' : '[ ]'} ${a[1]} (${WHO[a[0]][0]}${a[4] ? ', רשות' : ''}). ${noTags(a[2])}`).join('\n')}`).join('\n\n'), 'הרשימה הועתקה.');
});
