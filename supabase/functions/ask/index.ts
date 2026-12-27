import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { handle } from './handler.ts';

const as = (token: string, apikey: string) => createClient(Deno.env.get('SUPABASE_URL')!, apikey, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });

Deno.serve(req => handle(req, {
  apiKey: Deno.env.get('ANTHROPIC_API_KEY'),
  model: Deno.env.get('ANTHROPIC_MODEL') ?? 'claude-sonnet-5-6',
  origin: Deno.env.get('ALLOWED_ORIGIN') ?? 'null',
  today: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date()),
  fetch,
  // שרת ההזדהות מאמת את המשתמש, ו-RLS מאשר שהוא שייך למשק בית
  isMember: async (token, apikey) => {
    if (!apikey) return false;
    const sb = as(token, apikey);
    const { data: { user } } = await sb.auth.getUser(token);
    if (!user) return false;
    const { data } = await sb.from('members').select('user_id').eq('user_id', user.id).maybeSingle();
    return !!data;
  },
  take: async (token, apikey) => { const { data, error } = await as(token, apikey).rpc('take_ai'); if (error) console.error('take_ai', error.code); return data === true; }
}));
