import { db, HttpError } from '@/lib/server/db';
import { handle, ok, check, body } from '@/lib/server/api';
import { sendMail } from '@/lib/email/gmail';
import { FOLLOWUP_RECIPIENTS, followupMessage } from '@/lib/followup';

export const dynamic = 'force-dynamic';

// שליחת ההצעה להמשך טיפול (יפית / אודי) ישירות ברקע
export const POST = handle(async (req, { params }) => {
  const { to } = await body(req);
  const recipient = FOLLOWUP_RECIPIENTS.find((r) => r.name === to);
  if (!recipient) throw new HttpError(400, 'נמען לא מוכר');
  const quote = check(await db().from('quotes').select('*, business:businesses(id,name)').eq('id', params.id).single(), 'ההצעה לא נמצאה');
  const { subject, body: text } = followupMessage(quote, recipient);
  await sendMail({ to: recipient.email, subject, text });
  return ok({ ok: true, to: recipient.name });
});
