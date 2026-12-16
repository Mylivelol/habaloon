import { NextResponse } from 'next/server';
import { googleCreds } from '@/lib/server/config';

export async function GET(req) {
  const origin = req.nextUrl.origin;
  const { id, secret } = await googleCreds();
  if (!id || !secret) return NextResponse.redirect(new URL('/?tab=manage&gmail=nocreds', origin));
  const state = crypto.randomUUID();
  const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
    client_id: id, redirect_uri: `${origin}/api/gmail/callback`, response_type: 'code',
    scope: 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send', access_type: 'offline', prompt: 'consent select_account', state,
  });
  const res = NextResponse.redirect(url);
  res.cookies.set('hb_oauth', state, { httpOnly: true, sameSite: 'lax', maxAge: 600, path: '/' });
  return res;
}
