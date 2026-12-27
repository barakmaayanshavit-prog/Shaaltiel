import { KNOWLEDGE, REVIEW } from './knowledge.ts';

type Msg = { role: 'user' | 'assistant'; content: string };
export type Deps = {
  apiKey?: string; model: string; origin: string; today: string;
  isMember: (token: string, apikey: string) => Promise<boolean>;
  take: (token: string, apikey: string) => Promise<boolean>; // מכסה חודשית למשק הבית
  fetch: typeof fetch;
};
const DOMAINS = ['gov.il', 'btl.gov.il', 'kolzchut.org.il'];

export async function handle(req: Request, d: Deps): Promise<Response> {
  const headers = { 'access-control-allow-origin': d.origin, 'access-control-allow-headers': 'authorization, apikey, content-type', 'content-type': 'application/json', vary: 'origin' };
  const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return out(405, { code: 'method' });
  const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token || !await d.isMember(token, req.headers.get('apikey') ?? '')) return out(401, { code: 'unauthorized' });
  if (!d.apiKey) return out(503, { code: 'not_configured' });

  let body: { messages?: Msg[]; context?: string; web?: boolean; review?: boolean; images?: string[] };
  try { body = await req.json(); } catch { return out(400, { code: 'bad_request' }); }
  const m = body.messages;
  if (!Array.isArray(m) || !m.length || m.length > 12 || m[0].role !== 'user' || m.at(-1)!.role !== 'user'
    || m.some(x => !['user', 'assistant'].includes(x.role) || typeof x.content !== 'string' || !x.content.trim() || x.content.length > 12000)
    || (body.context !== undefined && (typeof body.context !== 'string' || body.context.length > 20000))) return out(400, { code: 'bad_request' });

  const img = body.images ?? [];
  if (!Array.isArray(img) || img.length > 5 || (img.length && !body.review) || img.some(x => typeof x !== 'string' || x.length > 3_000_000 || !/^[A-Za-z0-9+/]+=*$/.test(x))) return out(400, { code: 'bad_request' });
  if (!await d.take(token, req.headers.get('apikey') ?? '')) return out(429, { code: 'monthly_limit' });
  const messages = img.length ? [...m.slice(0, -1), { role: 'user', content: [...img.map(data => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } })), { type: 'text', text: m.at(-1)!.content }] }] : m;
  const system = `${KNOWLEDGE}${body.review ? '\n\n' + REVIEW : ''}\n\nהתאריך היום: ${d.today}` + (body.context ? `\n\n<user_data>\n${body.context}\n</user_data>` : '');
  const res = await d.fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': d.apiKey, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: d.model, max_tokens: 4000, system, messages,
      ...(body.web ? { tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 4, allowed_domains: DOMAINS }] } : {}) }) });
  if (!res.ok) { console.error('anthropic', res.status); return out(res.status === 429 || res.status === 529 ? 429 : 502, { code: res.status === 429 || res.status === 529 ? 'rate_limited' : 'upstream' }); }
  const j = await res.json();
  const blocks = (j.content ?? []).filter((b: { type: string }) => b.type === 'text');
  const seen = new Map<string, string>();
  for (const b of blocks) for (const c of b.citations ?? []) if (c.url?.startsWith('https://')) seen.set(c.url, c.title || c.url);
  const text = blocks.map((b: { text: string }) => b.text).join('');
  if (!text) return out(502, { code: 'upstream' });
  return out(200, { text, truncated: j.stop_reason !== 'end_turn', sources: [...seen].map(([url, title]) => ({ url, title })) });
}
