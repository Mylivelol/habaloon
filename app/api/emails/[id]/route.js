import { db } from '@/lib/server/db';
import { handle, ok, check, body } from '@/lib/server/api';
import { parseEmail } from '../route';

export const PUT = handle(async (req, { params }) => {
  const row = { ...parseEmail(await body(req)), updated_at: new Date().toISOString() };
  return ok(check(await db().from('emails').update(row).eq('id', params.id).select().single()));
});

export const DELETE = handle(async (req, { params }) => {
  check(await db().from('emails').delete().eq('id', params.id));
  return ok({ ok: true });
});
