import { NextResponse } from 'next/server';
import { db } from '@/lib/server/db';
import { googleCreds } from '@/lib/server/config';
import { profileEmail } from '@/lib/email/gmail';

export async function GET(req) {
  const origin = req.nextUrl.origin;
  const back = (r) => NextResponse.redirect(new URL(`/?tab=manage&gmail=${r}`, origin));
  const p = req.nextUrl.searchParams;
  if (p.get('error')) return back('denied');
  if (!p.get('code') || !p.get('state') || p.get('state') !== req.cookies.get('hb_oauth')?.value) return back('state');
  const { id, secret } = await googleCreds();
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code: p.get('code'), client_id: id, client_secret: secret, redirect_uri: `${origin}/api/gmail/callback`, grant_type: 'authorization_code' }),
  });
  const j = await r.json().catch(() => ({}));
  if (!j.refresh_token) return back('notoken');
  const email = await profileEmail(j.access_token);
  const { error } = await db().from('mailboxes').upsert({ email, refresh_token: j.refresh_token }, { onConflict: 'email' });
  const res = back(error ? 'dberror' : 'ok');
  res.cookies.set('hb_oauth', '', { path: '/', maxAge: 0 });
  return res;
}
