// השכבה היחידה שמכירה את Supabase: כניסה, נתונים ושאלות. שאר הקוד לא תלוי בספק.
var Platform = { names: { a: '', b: '' }, db: null };
(() => {
  const $ = id => document.getElementById(id), C = window.CONFIG || {};
  const msg = t => { $('gmsg').textContent = t; };
  if (!C.url || !C.key) { msg('האתר עוד לא מחובר ל-Supabase. חסרות ההגדרות SUPABASE_URL ו-SUPABASE_PUBLISHABLE_KEY.'); return; }
  const sb = window.supabase.createClient(C.url, C.key);
  let home = null;

  /* נתונים: אותו ממשק לכל האוספים */
  const cache = {}, subs = {}, seq = {};
  const fire = c => (subs[c] || []).forEach(s => s.ok({ docs: Object.entries(cache[c] || {}).map(([id, data]) => ({ id, data: () => data })) }));
  const load = async c => {
    const mine = seq[c] = (seq[c] || 0) + 1, out = {}, size = 500;
    try {
      for (let from = 0; ; from += size) { // דפים, כדי שלא תיחתך רשימה ארוכה
        const { data, error } = await sb.from('documents').select('id,data').eq('collection', c).order('id').range(from, from + size - 1);
        if (error) throw error;
        data.forEach(r => { out[r.id] = r.data; });
        if (data.length < size) break;
      }
      if (mine === seq[c]) { cache[c] = out; fire(c); }
    } catch (e) { (subs[c] || []).forEach(s => s.bad?.(e)); }
  };
  Platform.db = {
    doc: path => {
      const [collection, id] = path.split('/');
      const done = async p => { const { data, error } = await p; if (error) throw error; if (!data?.length) throw new Error('not saved'); await load(collection); };
      return {
        set: data => done(sb.from('documents').upsert({ household_id: home, collection, id, data }).select('id')),
        delete: () => done(sb.from('documents').delete().eq('household_id', home).eq('collection', collection).eq('id', id).select('id')) };
    },
    collection: c => ({ limit: () => ({ onSnapshot: (ok, bad) => { (subs[c] ??= []).push({ ok, bad }); load(c); } }) })
  };
  const reload = () => Object.keys(subs).forEach(load);
  const live = () => {
    sb.channel('ledger').on('postgres_changes', { event: '*', schema: 'public', table: 'documents' }, reload).subscribe();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reload(); });
  };

  /* שאלות לעוזר המס, דרך פונקציה בשרת. המפתח לא מגיע לדפדפן */
  Platform.ask = async ({ signal, ...body }) => {
    const { data: { session } } = await sb.auth.getSession();
    const r = await fetch(`${C.url}/functions/v1/ask`, { method: 'POST', signal, headers: { 'content-type': 'application/json', apikey: C.key, authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error('ask failed'), { code: r.status === 404 ? 'not_configured' : j.code });
    return j;
  };

  const b64 = blob => new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = bad; r.readAsDataURL(blob); });
  Platform.review = async ({ text, context, images }) => Platform.ask({ review: true, context, messages: [{ role: 'user', content: text }], images: await Promise.all(images.map(b64)) });

  /* כניסה */
  // האם פונקציית השאלות מותקנת ויש לה מפתח. בקשה ריקה נדחית ב-400 בלי לנצל מכסה
  const probe = async () => {
    try {
      const { data: { session } } = await sb.auth.getSession();
      const r = await fetch(`${C.url}/functions/v1/ask`, { method: 'POST', signal: AbortSignal.timeout(4000), headers: { 'content-type': 'application/json', apikey: C.key, authorization: `Bearer ${session?.access_token}` }, body: '{}' });
      return r.status === 400;
    } catch { return false; }
  };
  const script = src => new Promise((ok, bad) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = bad; document.body.append(s); });
  let opened = false;
  const open = async () => {
    if (opened) return; opened = true; msg('טוען…'); $('gfields').hidden = true;
    const { data, error } = await sb.from('members').select('household_id, households(name_a, name_b)').maybeSingle();
    if (error || !data) { opened = false; msg(error ? 'לא הצלחנו לטעון את הנתונים. בדקו חיבור ורעננו. אם המאגר לא היה פעיל שבוע, ייתכן ש-Supabase השהה אותו.' : 'לחשבון הזה אין גישה. אם זה חשבון ניסיון, ייתכן שהתקופה הסתיימה.'); $('gfields').hidden = false; return; }
    history.replaceState(null, '', '#start'); // כל פתיחה מתחילה בדף הבית, גם מקישור שמור
    home = data.household_id; Platform.names = { a: data.households.name_a, b: data.households.name_b };
    document.querySelectorAll('[data-n]').forEach(e => { e.textContent = Platform.names[e.dataset.n]; });
    Platform.version = C.version;
    Platform.ai = await probe();
    for (const f of ['engine.js', 'app.js', 'guide.js', 'flow.js', 'plan.js', 'actions.js', 'messages.js', 'decide.js', 'doc.js', 'biz.js', 'terms.js']) await script(f);
    live(); $('gate').remove();
  };
  $('login').onsubmit = async e => {
    e.preventDefault(); $('g-go').disabled = true; msg('');
    const { error } = await sb.auth.signInWithPassword({ email: $('g-mail').value.trim(), password: $('g-pass').value });
    $('g-go').disabled = false; $('g-pass').value = '';
    if (error) msg(error.status === 400 ? 'האימייל או הסיסמה לא נכונים.' : 'הכניסה נכשלה. בדקו חיבור ונסו שוב.'); else open();
  };
  $('out').onclick = async () => { await sb.auth.signOut({ scope: 'local' }); location.reload(); };
  sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && opened) location.reload(); });
  sb.auth.getSession().then(({ data }) => { if (data.session) open(); else { msg(''); $('gfields').hidden = false; $('g-mail').focus(); } });
})();
