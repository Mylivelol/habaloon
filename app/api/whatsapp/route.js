import { db, HttpError } from '@/lib/server/db';
import { handle, ok, check, body, reqString, str, period } from '@/lib/server/api';

const MAX = 2_000_000; // ~2MB טקסט

export const PUT = handle(async (req) => {
  const b = await body(req);
  const businessId = reqString(b.businessId, 'עסק');
  const { year, month } = period(b);
  const content = typeof b.content === 'string' ? b.content : '';
  if (content.length > MAX) throw new HttpError(413, 'התוכן גדול מדי (מעל 2MB)');
  const row = {
    business_id: businessId, year, month, content,
    source: b.source === 'upload' ? 'upload' : 'paste',
    file_name: str(b.fileName) || null,
    updated_at: new Date().toISOString(),
  };
  return ok(check(await db().from('whatsapp_logs').upsert(row, { onConflict: 'business_id,year,month' }).select().single()));
});
