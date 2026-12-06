import { db } from '@/lib/server/db';
import { handle, ok, body, check, str } from '@/lib/server/api';
import { getSetting, setSetting, googleCreds } from '@/lib/server/config';
import { accessToken, profileEmail } from '@/lib/email/gmail';

// ייבוא חד-פעמי של טוקנים שהיו ב-.env (GOOGLE_REFRESH_TOKENS) לטבלת mailboxes
async function importEnvTokens() {
  const raw = process.env.GOOGLE_REFRESH_TOKENS || process.env.GOOGLE_REFRESH_TOKEN || '';
  const tokens = raw.split(/[,\s]+/).filter(Boolean);
  for (const t of tokens) {
    try {
      const email = await profileEmail(await accessToken(t));
      await db().from('mailboxes').upsert({ email, refresh_token: t }, { onConflict: 'email', ignoreDuplicates: true });
    } catch (e) { console.error('ייבוא טוקן מ-.env נכשל:', e.message); }
  }
}

export const GET = handle(async (req) => {
  let rows = check(await db().from('mailboxes').select('id,email,created_at').order('created_at'));
  if (rows.length === 0 && (process.env.GOOGLE_REFRESH_TOKENS || process.env.GOOGLE_REFRESH_TOKEN) && !(await getSetting('env_tokens_done'))) {
    await importEnvTokens();
    await setSetting('env_tokens_done', '1');
    rows = check(await db().from('mailboxes').select('id,email,created_at').order('created_at'));
  }
  const creds = await googleCreds();
  return ok({
    mailboxes: rows,
    google: { clientId: creds.id, hasSecret: Boolean(creds.secret) },
    passwordFromApp: Boolean(await getSetting('app_password_hash')),
    redirectUri: new URL('/api/gmail/callback', req.nextUrl.origin).toString(),
  });
});

export const PUT = handle(async (req) => {
  const b = await body(req);
  if (typeof b.googleClientId === 'string') await setSetting('google_client_id', str(b.googleClientId));
  if (typeof b.googleClientSecret === 'string' && str(b.googleClientSecret)) await setSetting('google_client_secret', str(b.googleClientSecret));
  return ok({ ok: true });
});
