import { db, HttpError } from '@/lib/server/db';
import { handle, ok, check, body, reqString, str, period } from '@/lib/server/api';

export function parseEmail(b) {
  const sent = b.sent_at ? new Date(b.sent_at) : null;
  if (sent && isNaN(sent)) throw new HttpError(400, 'תאריך לא תקין');
  return {
    subject: reqString(b.subject, 'נושא'),
    from_addr: str(b.from_addr),
    to_addr: str(b.to_addr),
    sent_at: sent ? sent.toISOString() : null,
    body: str(b.body),
    snippet: str(b.body).slice(0, 200),
  };
}

// הוספה ידנית
export const POST = handle(async (req) => {
  const b = await body(req);
  const businessId = reqString(b.businessId, 'עסק');
  const { year, month } = period(b);
  const row = { ...parseEmail(b), business_id: businessId, year, month, source: 'manual' };
  return ok(check(await db().from('emails').insert(row).select().single()), 201);
});
