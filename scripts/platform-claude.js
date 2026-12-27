// שכבת הנתונים והשאלות כשהאתר רץ בתוך Claude
var Platform = { names: __NAMES__, version: __VERSION__, hot: window.claude?.hot };
document.querySelectorAll('[data-n]').forEach(e => { e.textContent = Platform.names[e.dataset.n]; });
(() => {
  const use = async n => { const x = await window.claude?.use?.(n); if (!x) throw { code: 'not_configured' }; return x; };
  Platform.db = {
    doc: p => ({ set: async d => (await use('db')).doc(p).set(d), delete: async () => (await use('db')).doc(p).delete() }),
    collection: c => ({ limit: n => ({ onSnapshot: (ok, bad) => { use('db').then(db => db.collection(c).limit(n).onSnapshot(ok, bad), bad); } }) }) };
  const today = () => new Date().toLocaleDateString('en-CA');
  Platform.ask = async ({ web, signal, messages, context }) => {
    const s = await use('sample');
    if (web) return s(`ענה בעברית, קצר, טקסט רגיל, לפי מקורות רשמיים בישראל (רשות המסים, ביטוח לאומי, כל-זכות). ציין לאיזו שנה הנתון שייך. התאריך היום ${today()}. השאלה: ${messages.at(-1).content}`, { signal, cache: false, webSearch: true });
    return s([{ role: 'user', content: `${KNOWLEDGE}\n\nהיום: ${today()}\n\nהנתונים:\n${context}` }, { role: 'assistant', content: 'הבנתי. מה השאלה?' }, ...messages], { signal, cache: false });
  };
  Platform.review = async ({ text, context, images }) => {
    const s = await use('sample'); if (images.length && !(await s.limits()).images) throw new Error('אי אפשר לשלוח קבצים מהתצוגה הזו. תארו את המסמך בתגובה.');
    return s(`${KNOWLEDGE}\n\n${REVIEW}\n\nהיום: ${today()}\n\n${context}\n\n${text}`, { cache: false, modelTier: 'complex', ...(images.length ? { images } : {}) });
  };
})();
