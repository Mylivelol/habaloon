import { NextResponse } from 'next/server';
import { checkPassword, createSession, COOKIE, authConfigured } from '@/lib/auth';
import { handle, body } from '@/lib/server/api';
import { getSetting } from '@/lib/server/config';
import { verifyHash } from '@/lib/server/password';

export const POST = handle(async (req) => {
  if (!authConfigured()) {
    return NextResponse.json({ error: 'SESSION_SECRET לא הוגדר בשרת (.env)' }, { status: 500 });
  }
  const { password } = await body(req);
  const pw = String(password || '');
  // סיסמה שהוגדרה מתוך האפליקציה (ניהול > הגדרות) גוברת על APP_PASSWORD שב-.env
  const stored = await getSetting('app_password_hash');
  let valid;
  if (stored) valid = verifyHash(pw, stored);
  else if (process.env.APP_PASSWORD) valid = await checkPassword(pw);
  else return NextResponse.json({ error: 'לא הוגדרה סיסמת כניסה' }, { status: 500 });
  if (!valid) return NextResponse.json({ error: 'סיסמה שגויה' }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await createSession(), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
    path: '/', maxAge: 30 * 24 * 3600,
  });
  return res;
});
