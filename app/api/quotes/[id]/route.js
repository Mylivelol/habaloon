import { db } from '@/lib/server/db';
import { handle, ok, check, body } from '@/lib/server/api';
import { upsertBusiness } from '@/lib/server/businesses';
import { parseQuote } from '../route';

export const PUT = handle(async (req, { params }) => {
  const p = parseQuote(await body(req));
  const business = await upsertBusiness(p.business);
  const row = check(
    await db().from('quotes')
      .update({ business_id: business.id, agent_name: p.agent_name, content: p.content, quoted_by: p.quoted_by, year: p.year, month: p.month, updated_at: new Date().toISOString() })
      .eq('id', params.id)
      .select('*, business:businesses(id,name,whatsapp_group,email)').single()
  );
  return ok(row);
});

export const DELETE = handle(async (req, { params }) => {
  check(await db().from('quotes').delete().eq('id', params.id));
  return ok({ ok: true });
});
