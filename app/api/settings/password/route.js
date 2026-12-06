import { handle, ok, body, str } from '@/lib/server/api';
import { HttpError } from '@/lib/server/db';
import { getSetting, setSetting } from '@/lib/server/config';
import { hashPassword, verifyHash } from '@/lib/server/password';
import { checkPassword } from '@/lib/auth';

export const POST = handle(async (req) => {
  const b = await body(req);
  const current = String(b.current || ''), next = str(b.next);
  const stored = await getSetting('app_password_hash');
  const valid = stored ? verifyHash(current, stored) : await checkPassword(current);
  if (!valid) throw new HttpError(403, 'הסיסמה הנוכחית שגויה');
  if (next.length < 6) throw new HttpError(400, 'הסיסמה החדשה חייבת להכיל לפחות 6 תווים');
  await setSetting('app_password_hash', hashPassword(next));
  return ok({ ok: true });
});
