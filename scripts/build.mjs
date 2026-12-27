// מקור אחד לכללים: rules/. מכאן נוצרים rates.js של האתר והידע של הפונקציה.
import { readFileSync as r, writeFileSync as w, cpSync, mkdirSync, rmSync, readdirSync } from 'node:fs';
process.chdir(new URL('..', import.meta.url).pathname);
const rates = JSON.parse(r('rules/rates.json', 'utf8')), version = JSON.parse(r('package.json', 'utf8')).version;
const docs = ['assistant.md', ...readdirSync('rules').filter(f => f.endsWith('.md') && !['assistant.md', 'review.md'].includes(f)).sort()];
const knowledge = docs.map(f => r('rules/' + f, 'utf8').trim()).join('\n\n') + `\n\nכללים ושיעורים מאומתים (JSON):\n${JSON.stringify(rates)}`;
const file = `// נוצר על ידי scripts/build.mjs. לא לערוך כאן.\nexport const KNOWLEDGE = ${JSON.stringify(knowledge)};\nexport const REVIEW = ${JSON.stringify(r('rules/review.md', 'utf8').trim())};\n`;
const target = 'supabase/functions/ask/knowledge.ts';
if (process.argv.includes('--check')) {
  if (r(target, 'utf8') !== file) { console.error('knowledge.ts לא מעודכן. להריץ npm run build ולשמור את הקובץ.'); process.exit(1); }
  process.exit(0);
}
w(target, file);
if (process.argv.includes('--claude')) { // אותה מערכת, בתוך Claude: בלי מסך כניסה, עם שכבת platform אחרת
  rmSync('dist-claude', { recursive: true, force: true }); cpSync('web', 'dist-claude', { recursive: true });
  for (const f of ['platform.js', 'vendor/supabase-2.120.0.js', 'vendor/LICENSE-supabase.txt']) rmSync('dist-claude/' + f, { force: true });
  let h = r('web/index.html', 'utf8');
  const cut = (a, b) => { const i = h.indexOf(a), j = h.indexOf(b, i); if (i < 0 || j < 0) throw new Error('חסר ב-index.html: ' + a); h = h.slice(0, i) + h.slice(j + b.length); };
  cut('<meta http-equiv="Content-Security-Policy"', '>\n'); cut('<meta name="robots"', '>\n'); cut('<style>#gate', '</form></div>\n'); cut('<div class="row" style="margin-top:14px"><button type="button" id="bk-save">', '</div>'); cut('<script src="vendor/supabase', '</body>');
  h = h.replace('<meta name="viewport"', `<meta name="claude:search" content="כלי משותף לזוג לניהול מס בישראל, בשני מסלולים. מס: צעדים להחזר וחישוב לכל שנה מ-2020. עוסק מורשה: מדריך פתיחת תיק עם בדיקת מסמכים, הכנת חשבוניות, הנהלת חשבונות, מע״מ ועוזר מס. דף בעברית עם ציר מועדים שחור וסמן כתום.">\n<meta name="viewport"`)
    .replace('</html>', ['rates', 'knowledge', 'platform', 'engine', 'app', 'guide', 'flow', 'plan', 'actions', 'messages', 'decide', 'doc', 'biz', 'terms'].map(f => `<script src="${f}.js"></script>`).join('') + '\n</body></html>');
  w('dist-claude/index.html', h); w('dist-claude/rates.js', `var RATES = ${JSON.stringify(rates)};\n`);
  w('dist-claude/knowledge.js', file.replaceAll('export const', 'var'));
  w('dist-claude/platform.js', r('scripts/platform-claude.js', 'utf8').replace('__NAMES__', JSON.stringify({ a: process.env.NAME_A ?? 'בעלת העסק', b: process.env.NAME_B ?? 'בן הזוג' })).replace('__VERSION__', JSON.stringify(version)));
  console.log('dist-claude מוכן'); process.exit(0);
}
if (process.argv.includes('--local')) { // קובץ אחד שנפתח בדפדפן, ושני קובצי טקסט לפרויקט ב-Claude
  rmSync('dist-local', { recursive: true, force: true }); mkdirSync('dist-local');
  const names = { a: process.env.NAME_A ?? 'בעלת העסק', b: process.env.NAME_B ?? 'בן הזוג' };
  let h = r('web/index.html', 'utf8');
  for (const [a, b] of [['<meta http-equiv="Content-Security-Policy"', '>\n'], ['<style>#gate', '</form></div>\n'], ['<button type="button" id="out">', '</button>'], ['<script src="vendor/supabase', '</body>']]) { const i = h.indexOf(a), j = h.indexOf(b, i); if (i < 0 || j < 0) throw new Error('חסר ב-index.html: ' + a); h = h.slice(0, i) + h.slice(j + b.length); }
  const js = [`var RATES = ${JSON.stringify(rates)};`, r('scripts/platform-local.js', 'utf8').replace('__NAMES__', JSON.stringify(names)).replace('__VERSION__', JSON.stringify(version)), ...['engine', 'app', 'guide', 'flow', 'plan', 'actions', 'messages', 'decide', 'doc', 'biz', 'terms'].map(f => r(`web/${f}.js`, 'utf8'))];
  w('dist-local/shraga.html', h.replace('</html>', () => js.map(x => `<script>${x.replaceAll('</script', '<\\/script')}</script>`).join('\n') + '\n</body></html>'));
  w('dist-local/knowledge.md', `# הידע של שאלתיאל, גרסה ${version}\n\n` + knowledge.slice(knowledge.indexOf('\n\n') + 2) + '\n\n# בדיקת מסמך\n' + r('rules/review.md', 'utf8').split('ענה רק ב-JSON')[0].trim() + '\n');
  w('dist-local/instructions.md', r('rules/assistant.md', 'utf8').trim() + '\n' + r('scripts/handoff.md', 'utf8'));
  console.log('dist-local מוכן'); process.exit(0);
}
const url = process.env.SUPABASE_URL ?? '', key = process.env.SUPABASE_PUBLISHABLE_KEY ?? '';
const role = key.split('.').length === 3 ? JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).role : null;
if (key.startsWith('sb_secret_') || (role && role !== 'anon')) { console.error('זה מפתח סודי. באתר מותר רק publishable key.'); process.exit(1); }
if (process.env.CI_DEPLOY && !(/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) && key)) { console.error('חסרים SUPABASE_URL או SUPABASE_PUBLISHABLE_KEY'); process.exit(1); }
rmSync('dist', { recursive: true, force: true }); cpSync('web', 'dist', { recursive: true });
w('dist/rates.js', `var RATES = ${JSON.stringify(rates)};\n`);
w('dist/config.js', `window.CONFIG = ${JSON.stringify({ url, key, version })};\n`);
console.log(`dist מוכן, גרסה ${version}, כללים מ-${rates.checked}`);
