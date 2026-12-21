import { db } from '@/lib/server/db';
import { handle, ok, check, body, reqString, optEmail, str } from '@/lib/server/api';
import { nameKey } from '@/lib/server/businesses';

export const PATCH = handle(async (req, { params }) => {
  const b = await body(req);
  const name = reqString(b.name, 'שם העסק').replace(/\s+/g, ' ');
  const patch = {
    name, name_key: nameKey(name),
    whatsapp_group: str(b.whatsapp_group),
    email: optEmail(b.email),
    updated_at: new Date().toISOString(),
  };
  const row = check(await db().from('businesses').update(patch).eq('id', params.id).select().single());
  return ok(row);
});

export const DELETE = handle(async (req, { params }) => {
  check(await db().from('businesses').delete().eq('id', params.id));
  return ok({ ok: true });
});
