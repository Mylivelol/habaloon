import { db } from '@/lib/server/db';
import { handle, ok, check } from '@/lib/server/api';
import { setSetting } from '@/lib/server/config';

export const DELETE = handle(async (_req, { params }) => {
  check(await db().from('mailboxes').delete().eq('id', params.id));
  await setSetting('env_tokens_done', '1'); // אחרי הסרה ידנית לא מייבאים שוב מ-.env
  return ok({ ok: true });
});
