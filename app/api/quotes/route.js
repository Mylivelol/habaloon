import { db } from '@/lib/server/db';
import { handle, ok, check, body, reqString, optEmail, str, period } from '@/lib/server/api';
import { upsertBusiness } from '@/lib/server/businesses';

export const dynamic = 'force-dynamic';

export function parseQuote(b) {
  return {
    business: {
      name: reqString(b.business_name, 'שם הלקוח (העסק)'),
      whatsapp_group: str(b.whatsapp_group),
      email: optEmail(b.email),
    },
    agent_name: reqString(b.agent_name, 'שם הסוכן'),
    content: reqString(b.content, 'תוכן ההצעה'),
    quoted_by: reqString(b.quoted_by, 'מי נתן הצעת מחיר'),
    ...period(b),
  };
}

export const GET = handle(async (req) => {
  const sp = new URL(req.url).searchParams;
  let q = db().from('quotes')
    .select('*, business:businesses!inner(id,name,whatsapp_group,email)')
    .order('created_at', { ascending: false })
    .limit(500);
  if (sp.get('year')) q = q.eq('year', Number(sp.get('year')));
  if (sp.get('month')) q = q.eq('month', Number(sp.get('month')));
  if (sp.get('quoted_by')) q = q.eq('quoted_by', sp.get('quoted_by'));
  const text = (sp.get('q') || '').replace(/[%,()]/g, ' ').trim();
  if (text) q = q.ilike('business.name', `%${text}%`);
  return ok(check(await q));
});

export const POST = handle(async (req) => {
  const p = parseQuote(await body(req));
  const business = await upsertBusiness(p.business);
  const row = check(
    await db().from('quotes')
      .insert({ business_id: business.id, agent_name: p.agent_name, content: p.content, quoted_by: p.quoted_by, year: p.year, month: p.month })
      .select('*, business:businesses(id,name,whatsapp_group,email)').single()
  );
  return ok(row, 201);
});
