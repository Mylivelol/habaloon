// הרצה חד-פעמית להפקת GOOGLE_REFRESH_TOKEN:
//   GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=... npm run gmail-token
import http from 'node:http';

// טעינת .env (בלי תלות חיצונית)
import fs from 'node:fs';
try {
  for (const line of fs.readFileSync(new URL('../.env', import.meta.url), 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch {}

const id = process.env.GOOGLE_CLIENT_ID;
const secret = process.env.GOOGLE_CLIENT_SECRET;
if (!id || !secret) { console.error('הגדירו GOOGLE_CLIENT_ID ו-GOOGLE_CLIENT_SECRET'); process.exit(1); }
const redirect = 'http://localhost:53682/oauth2callback';

const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
  client_id: id, redirect_uri: redirect, response_type: 'code',
  scope: 'https://www.googleapis.com/auth/gmail.readonly', access_type: 'offline', prompt: 'consent',
});
console.log('\nפתחו בדפדפן, התחברו עם תיבת המייל של המשרד ואשרו:\n\n' + url + '\n');

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, redirect);
  if (u.pathname !== '/oauth2callback') { res.end(); return; }
  const code = u.searchParams.get('code');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: id, client_secret: secret, redirect_uri: redirect, grant_type: 'authorization_code' }),
  });
  const j = await r.json();
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end('<h2>אפשר לסגור את החלון וחזור לטרמינל</h2>');
  if (j.refresh_token) console.log('\nהוסיפו את הטוקן הזה לרשימה ב-.env בשורה GOOGLE_REFRESH_TOKENS (כמה תיבות מפרידים בפסיק):\n\n' + j.refresh_token + '\n');
  else console.error('לא התקבל refresh_token:', j);
  setTimeout(() => { server.close(); server.closeAllConnections?.(); }, 300);
});
server.listen(53682);
