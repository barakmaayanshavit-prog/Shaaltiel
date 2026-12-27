// גרסה לקובץ אחד: הנתונים בדפדפן, בלי שרת ובלי AI. השאלות מועתקות לשיחה עם שאלתיאל
var Platform = { names: __NAMES__, version: __VERSION__, local: true };
document.querySelectorAll('[data-n]').forEach(e => { e.textContent = Platform.names[e.dataset.n]; });
(() => {
  const key = c => 'shraga:' + c, read = c => JSON.parse(localStorage.getItem(key(c)) || '{}'), subs = {};
  const fire = c => (subs[c] || []).forEach(f => f({ docs: Object.entries(read(c)).map(([id, d]) => ({ id, data: () => d })) }));
  const edit = (p, fn) => { const [c, id] = p.split('/'), all = read(c); fn(all, id); localStorage.setItem(key(c), JSON.stringify(all)); fire(c); };
  Platform.db = {
    doc: p => ({ set: async d => edit(p, (a, id) => { a[id] = d; }), delete: async () => edit(p, (a, id) => { delete a[id]; }) }),
    collection: c => ({ limit: () => ({ onSnapshot: (ok, bad) => { (subs[c] ??= []).push(ok); setTimeout(() => { try { fire(c); } catch (e) { bad(e); } }); } }) }) };
  Platform.saved = at => { try { if (at) localStorage.setItem('shraga-backup', at); return localStorage.getItem('shraga-backup'); } catch { return null; } };
  addEventListener('storage', e => { if (e.key?.startsWith('shraga:')) fire(e.key.slice(7)); });
})();
