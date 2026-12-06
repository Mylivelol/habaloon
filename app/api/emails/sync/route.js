import { db, HttpError } from '@/lib/server/db';
import { handle, ok, check, body, reqString, period } from '@/lib/server/api';
import { fetchEmails } from '@/lib/email';

export const maxDuration = 60;

export const POST = handle(async (req) => {
  const b = await body(req);
  const businessId = reqString(b.businessId, 'עסק');
  const { year, month } = period(b);
  const business = check(await db().from('businesses').select('*').eq('id', businessId).maybeSingle());
  if (!business) throw new HttpError(404, 'העסק לא נמצא');
  if (!business.email) throw new HttpError(400, 'לעסק אין כתובת אימייל מוגדרת');

  const mails = await fetchEmails({ address: business.email, year, month });
  if (mails.length) {
    const rows = mails.map((m) => ({ ...m, business_id: businessId, year, month, source: 'gmail' }));
    // ignoreDuplicates: מייל שכבר נשמר (וייתכן שנערך ידנית) לא נדרס
    check(await db().from('emails').upsert(rows, { onConflict: 'business_id,gmail_id', ignoreDuplicates: true }));
  }
  return ok({ fetched: mails.length });
});
