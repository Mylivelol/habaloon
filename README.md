# הבלון – ניהול הצעות מחיר ודוחות חודשיים

Next.js 14 (עברית / RTL) + Supabase (Postgres) + Gmail API בצד שרת.

## מבנה
```
supabase/schema.sql      סכמת מסד הנתונים (להרצה חד-פעמית)
middleware.js            חסימת גישה ללא התחברות
lib/auth.js              סיסמת צוות + cookie חתום
lib/server/              db (Supabase service role), עזרי API, upsert עסקים
lib/email/               שכבת אימייל: index.js (בחירת ספק) + gmail.js
lib/whatsapp.js          פענוח/סינון ייצוא צ'אט ווצאפ לפי חודש
lib/reportText.js        בניית הדוח כטקסט (נקודת הרחבה לייצוא עתידי)
app/api/*                נתיבי שרת: businesses, quotes, team, report, whatsapp, emails
components/*             QuoteForm, QuotesList, ReportView, WhatsAppSection, EmailSection, ManageView
scripts/get-gmail-token.mjs   הפקת refresh token ל-Gmail
```

## הרצה
1. **Supabase**: צרו פרויקט ב-supabase.com → SQL Editor → הדביקו והריצו את `supabase/schema.sql`.
   העתיקו מ-Project Settings → API: `Project URL` ו-`service_role key`.
2. `cp .env.example .env` ומלאו: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_PASSWORD` (סיסמת הצוות), `SESSION_SECRET` (`openssl rand -hex 32`).
3. `npm install` ואז `npm run dev` → http://localhost:3000 (כניסה עם APP_PASSWORD).

## חיבור Gmail (אופציונלי עד שצריך מיילים)
1. ב-Google Cloud Console: צרו פרויקט → APIs & Services → הפעילו **Gmail API**.
2. OAuth consent screen (Internal אם יש Google Workspace; אחרת External + הוסיפו את כתובת המשרד כ-Test user).
3. Credentials → Create OAuth client ID (Web application) → Authorized redirect URI: `http://localhost:53682/oauth2callback`.
4. הריצו: `GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=... npm run gmail-token`, התחברו עם תיבת המייל של המשרד (הרשאת קריאה בלבד) והעתיקו את `GOOGLE_REFRESH_TOKEN` ל-`.env` (יחד עם ה-ID וה-Secret).
5. המערכת מחפשת מיילים שבהם כתובת העסק ב-To/CC באותו חודש (שעון ישראל) בתיבה המחוברת. מיילים נשמרים במסד; "רענון" מוסיף חדשים בלי לדרוס עריכות ידניות.
Microsoft Graph: להוסיף `lib/email/graph.js` עם `fetchMonthEmails({address,year,month})` ולחבר ב-`lib/email/index.js` (`EMAIL_PROVIDER=graph`).

## פריסה
Vercel: ייבאו את הריפו, הגדירו את משתני `.env` ב-Environment Variables. כל הגישה למסד ולמייל היא מהשרת בלבד; ה-RLS מופעל ואין מדיניות, כך שמפתח anon חסר גישה.

## הערות
- כניסה: סיסמה משותפת לצוות (פשוט ומהיר). אם תרצו משתמשים אישיים – אפשר להחליף ל-Supabase Auth.
- הסרת איש צוות = השבתה (היסטוריית ההצעות נשמרת).
- ייצוא: כרגע "העתקה כטקסט" והדפסה (כולל PDF מהדפדפן); פורמט סופי יתווסף ב-`lib/reportText.js`.
