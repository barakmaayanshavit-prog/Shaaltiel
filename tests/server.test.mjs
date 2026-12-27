import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
import { handle } from '../supabase/functions/ask/handler.ts'; import { report } from '../scripts/monthly.mjs';
const call = async (body, over = {}, h = { authorization: 'Bearer t', apikey: 'k' }) => {
  let sent; const d = { apiKey: 'x', model: 'm', origin: 'https://o', today: '2026-12-24', isMember: async t => t === 't', take: async () => true, fetch: async (u, o) => { sent = JSON.parse(o.body); return Response.json({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'כן', citations: [{ url: 'https://gov.il/a', title: 'א' }, { url: 'javascript:1', title: 'ב' }] }] }); }, ...over };
  const r = await handle(new Request('http://x', { method: 'POST', headers: h, body: JSON.stringify(body) }), d); return { s: r.status, j: await r.json(), sent };
};
const q = [{ role: 'user', content: 'שאלה' }];
test('רק חברים', async () => { assert.equal((await call({ messages: q }, {}, {})).s, 401); const r = await call({ messages: q }, {}, { authorization: 'Bearer other', apikey: 'k' }); assert.equal(r.s, 401); assert.equal(r.sent, undefined); });
test('בלי מפתח', async () => assert.equal((await call({ messages: q }, { apiKey: undefined })).j.code, 'not_configured'));
test('תשובה ומקורות', async () => { const r = await call({ messages: q, web: true }); assert.deepEqual(r.j, { text: 'כן', truncated: false, sources: [{ url: 'https://gov.il/a', title: 'א' }] }); assert.ok(!r.sent.system.includes('<user_data>')); assert.equal(r.sent.tools[0].name, 'web_search'); });
test('הכללים צרובים בשרת', async () => { const r = await call({ messages: q, context: 'נתון' }); assert.ok(r.sent.system.includes('monthly_brackets') && r.sent.system.includes('נתון') && !r.sent.tools); });
test('קלט לא תקין', async () => { for (const m of [[], [{ role: 'system', content: 'x' }], Array(13).fill(q[0]), [{ role: 'user', content: 'x'.repeat(12001) }]]) assert.equal((await call({ messages: m })).s, 400); });
test('מכסה חודשית', async () => { const r = await call({ messages: q }, { take: async () => false }); assert.equal(r.j.code, 'monthly_limit'); assert.equal(r.sent, undefined); });
test('עומס', async () => assert.equal((await call({ messages: q }, { fetch: async () => new Response('', { status: 429 }) })).j.code, 'rate_limited'));
test('מפתח סודי נחסם בבנייה', () => assert.throws(() => execFileSync('node', ['scripts/build.mjs'], { env: { ...process.env, SUPABASE_PUBLISHABLE_KEY: 'sb_secret_x' }, stdio: 'pipe' })));
test('דוח חודשי', () => { const R = JSON.parse(readFileSync('rules/rates.json')); assert.match(report(R, '2026-12-25'), /אין שנה חסרה/); assert.match(report(R, '2035-01-03'), /אין נתון ל-2035/); });
test('בדיקת מסמך', async () => { const r = await call({ messages: q, review: true, images: ['aGk='] }); assert.equal(r.sent.messages[0].content[0].type, 'image'); assert.match(r.sent.system, /verdict/); assert.equal((await call({ messages: q, images: ['aGk='] })).s, 400); assert.equal((await call({ messages: q, review: true, images: Array(6).fill('aGk=') })).s, 400); });
