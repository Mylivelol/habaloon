import { db } from '@/lib/server/db';
import { handle, ok, check, body, reqString, optEmail, str } from '@/lib/server/api';
import { nameKey } from '@/lib/server/businesses';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  return ok(check(await db().from('businesses').select('*').order('name')));
});

// הוספת עסק מראש (בלשונית "ניהול")
export const POST = handle(async (req) => {
  const b = await body(req);
  const name = reqString(b.name, 'שם העסק').replace(/\s+/g, ' ');
  const row = check(
    await db().from('businesses')
      .insert({ name, name_key: nameKey(name), whatsapp_group: str(b.whatsapp_group), email: optEmail(b.email) })
      .select().single()
  );
  return ok(row, 201);
});
