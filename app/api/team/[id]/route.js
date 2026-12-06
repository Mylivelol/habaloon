import { db } from '@/lib/server/db';
import { handle, ok, check, body } from '@/lib/server/api';

// הסרה = השבתה (active=false) כדי לשמור על היסטוריית ההצעות
export const PATCH = handle(async (req, { params }) => {
  const { active } = await body(req);
  return ok(check(await db().from('team_members').update({ active: Boolean(active) }).eq('id', params.id).select().single()));
});
