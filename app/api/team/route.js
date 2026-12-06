import { db } from '@/lib/server/db';
import { handle, ok, check, body, reqString } from '@/lib/server/api';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  return ok(check(await db().from('team_members').select('*').order('sort').order('name')));
});

export const POST = handle(async (req) => {
  const name = reqString((await body(req)).name, 'שם');
  // אם קיים (גם לא פעיל) - מפעילים מחדש
  const existing = check(await db().from('team_members').select('*').eq('name', name).maybeSingle());
  if (existing) {
    return ok(check(await db().from('team_members').update({ active: true }).eq('id', existing.id).select().single()));
  }
  return ok(check(await db().from('team_members').insert({ name, sort: 100 }).select().single()), 201);
});
