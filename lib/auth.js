// עובד גם ב-Edge (middleware) וגם ב-Node: Web Crypto בלבד.
export const COOKIE = 'hb_session';
const enc = new TextEncoder();

async function hmac(msg) {
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(process.env.SESSION_SECRET || ''),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export function authConfigured() {
  return Boolean(process.env.SESSION_SECRET);
}

export async function checkPassword(input) {
  if (!authConfigured() || !process.env.APP_PASSWORD) return false;
  return safeEqual(await hmac('pw:' + input), await hmac('pw:' + process.env.APP_PASSWORD));
}

export async function createSession() {
  const exp = String(Date.now() + 30 * 24 * 3600 * 1000);
  return `${exp}.${await hmac('s:' + exp)}`;
}

export async function verifySession(value) {
  // בפיתוח מקומי בלי הגדרת סיסמה - כניסה חופשית. בפרודקשן חובה להגדיר.
  if (!authConfigured()) return process.env.NODE_ENV !== 'production';
  if (!value) return false;
  const [exp, sig] = value.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmac('s:' + exp));
}
