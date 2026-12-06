import { db, HttpError } from '@/lib/server/db';
import { handle, ok, check, period } from '@/lib/server/api';

export const dynamic = 'force-dynamic';

export const GET = handle(async (req) => {
  const sp = new URL(req.url).searchParams;
  const id = sp.get('businessId');
  if (!id) throw new HttpError(400, 'לא נבחר עסק');
  const { year, month } = period({ year: sp.get('year'), month: sp.get('month') });

  const business = check(await db().from('businesses').select('*').eq('id', id).maybeSingle());
  if (!business) throw new HttpError(404, 'העסק לא נמצא');

  const [quotes, whatsapp, emails] = await Promise.all([
    db().from('quotes').select('*').eq('business_id', id).eq('year', year).eq('month', month).order('created_at'),
    db().from('whatsapp_logs').select('*').eq('business_id', id).eq('year', year).eq('month', month).maybeSingle(),
    db().from('emails').select('*').eq('business_id', id).eq('year', year).eq('month', month).order('sent_at'),
  ]);
  return ok({ business, year, month, quotes: check(quotes), whatsapp: check(whatsapp), emails: check(emails) });
});
