import { HttpError } from '../server/db';

// שליפת מיילים מ-Gmail API (הרשאת gmail.readonly) - הכול בצד שרת.
// התיבות והגדרות Google נשמרות במסד הנתונים (ניהול > הגדרות). ערכי .env משמשים כגיבוי.
import { db } from '../server/db';
import { googleCreds, getSetting } from '../server/config';

export async function accessToken(refreshToken) {
  const { id: GOOGLE_CLIENT_ID, secret: GOOGLE_CLIENT_SECRET } = await googleCreds();
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !refreshToken) {
    throw new HttpError(501, 'חיבור Gmail לא הוגדר. ב"ניהול" הגדירו Client ID ו-Client Secret של Google וחברו תיבת מייל.');
  }
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET,
      refresh_token: refreshToken, grant_type: 'refresh_token',
    }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new HttpError(502, `אימות מול Google נכשל: ${j.error_description || j.error || res.status}`);
  return j.access_token;
}

export async function profileEmail(token) {
  return (await gget(token, 'profile')).emailAddress;
}

async function mailboxTokens() {
  const { data } = await db().from('mailboxes').select('email,refresh_token');
  const list = (data || []).map((m) => ({ email: m.email, token: m.refresh_token }));
  if (list.length === 0 && !(await getSetting('env_tokens_done'))) {
    const raw = process.env.GOOGLE_REFRESH_TOKENS || process.env.GOOGLE_REFRESH_TOKEN || '';
    raw.split(/[,\s]+/).filter(Boolean).forEach((t) => list.push({ email: '(.env)', token: t }));
  }
  return list;
}

async function gget(token, path) {
  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw new HttpError(502, `Gmail API: ${j.error?.message || res.status}`);
  }
  return res.json();
}

// גבולות החודש לפי שעון ישראל, כשניות epoch
function tzOffsetMs(utcMs, timeZone = 'Asia/Jerusalem') {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(new Date(utcMs)).reduce((a, p) => ((a[p.type] = p.value), a), {});
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}
function monthStartSec(year, month) {
  const guess = Date.UTC(year, month - 1, 1);
  return Math.floor((guess - tzOffsetMs(guess)) / 1000);
}

const b64 = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');

function extractBody(payload) {
  let plain = '', html = '';
  (function walk(p) {
    if (!p) return;
    if (p.mimeType === 'text/plain' && p.body?.data && !plain) plain = b64(p.body.data);
    else if (p.mimeType === 'text/html' && p.body?.data && !html) html = b64(p.body.data);
    (p.parts || []).forEach(walk);
  })(payload);
  if (plain) return plain;
  return html
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>|<\/p>|<\/div>|<\/tr>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n');
}

async function fetchFromMailbox(refreshToken, { address, after, before }) {
  const token = await accessToken(refreshToken);
  const profile = await gget(token, 'profile');
  const mailbox = profile.emailAddress;
  // address יכול להכיל כמה כתובות מופרדות בפסיק – מחפשים את כולן
  const addrs = String(address).split(/[,;\s]+/).filter(Boolean);
  const q = `(${addrs.map((a) => `to:${a} OR cc:${a}`).join(' OR ')}) after:${after} before:${before}`;

  const ids = [];
  let pageToken = '';
  do {
    const r = await gget(token, `messages?maxResults=100&q=${encodeURIComponent(q)}${pageToken ? `&pageToken=${pageToken}` : ''}`);
    (r.messages || []).forEach((m) => ids.push(m.id));
    pageToken = r.nextPageToken || '';
  } while (pageToken && ids.length < 500);

  const out = [];
  for (let i = 0; i < ids.length; i += 10) {
    const batch = await Promise.all(ids.slice(i, i + 10).map((id) => gget(token, `messages/${id}?format=full`)));
    for (const m of batch) {
      const h = (n) => m.payload?.headers?.find((x) => x.name.toLowerCase() === n)?.value || '';
      const messageId = h('message-id').trim();
      out.push({
        // Message-ID זהה בכל התיבות => אותו מייל שנמצא בשתי תיבות נשמר פעם אחת
        gmail_id: messageId || `${mailbox}:${m.id}`,
        subject: h('subject') || '(ללא נושא)',
        from_addr: h('from'),
        to_addr: h('to'),
        sent_at: new Date(Number(m.internalDate)).toISOString(),
        snippet: (m.snippet || '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&'),
        body: extractBody(m.payload).slice(0, 20000),
      });
    }
  }
  return out;
}

export async function fetchMonthEmails({ address, year, month }) {
  const tokens = await mailboxTokens();
  if (tokens.length === 0) await accessToken(''); // זורק הודעת "לא הוגדר"
  const after = monthStartSec(year, month);
  const before = monthStartSec(month === 12 ? year + 1 : year, month === 12 ? 1 : month + 1);

  const all = new Map();
  for (const t of tokens) {
    let mails;
    try { mails = await fetchFromMailbox(t.token, { address, after, before }); }
    catch (e) { throw new HttpError(e.status || 502, `תיבה ${t.email}: ${e.message}`); }
    for (const mail of mails) if (!all.has(mail.gmail_id)) all.set(mail.gmail_id, mail);
  }
  return [...all.values()];
}

// שליחת מייל מתיבה מחוברת (הרשאת gmail.send). מנסה כל תיבה עד שאחת מצליחה.
export async function sendMail({ to, subject, text }) {
  const tokens = await mailboxTokens();
  if (tokens.length === 0) await accessToken(''); // זורק הודעת "לא הוגדר"
  const enc = (v) => `=?UTF-8?B?${Buffer.from(v, 'utf8').toString('base64')}?=`;
  const mime = [
    `To: ${to}`,
    `Subject: ${enc(subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(text, 'utf8').toString('base64'),
  ].join('\r\n');
  const raw = Buffer.from(mime).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  let lastErr = '';
  for (const t of tokens) {
    let token;
    try { token = await accessToken(t.token); } catch (e) { lastErr = e.message; continue; }
    const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw }),
    });
    if (res.ok) return { from: t.email };
    const j = await res.json().catch(() => ({}));
    lastErr = j.error?.message || String(res.status);
  }
  throw new HttpError(403, `השליחה נכשלה (${lastErr}). ב"ניהול" לחצו "חיבור תיבת מייל" מחדש ואשרו גם הרשאת שליחה.`);
}
