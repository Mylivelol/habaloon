import { MONTHS, fmtDateTime } from './dates';

// בניית דוח כטקסט (להעתקה). נקודת הרחבה נוחה לייצוא עתידי (PDF/Word/Excel).
export function buildReportText({ business, year, month, quotes, whatsapp, emails }) {
  const L = [];
  L.push(`דוח חודשי - ${business.name} - ${MONTHS[month - 1]} ${year}`);
  L.push(`קבוצת ווצאפ: ${business.whatsapp_group || '—'}`);
  L.push(`אימייל: ${business.email || '—'}`);
  L.push('', `=== הצעות מחיר (${quotes.length}) ===`);
  quotes.forEach((q, i) => {
    L.push(`${i + 1}. סוכן: ${q.agent_name} | נתן הצעה: ${q.quoted_by} | הוזן: ${fmtDateTime(q.created_at)}`, q.content, '');
  });
  L.push('', '=== הודעות ווצאפ ===', whatsapp?.content?.trim() || '(לא הוזנו הודעות)');
  L.push('', `=== אימיילים (${emails.length}) ===`);
  emails.forEach((e, i) => {
    L.push(`${i + 1}. ${e.subject}`, `   ${fmtDateTime(e.sent_at)} | מאת: ${e.from_addr || '—'} | אל: ${e.to_addr || '—'}`, `   ${e.body || e.snippet || ''}`, '');
  });
  return L.join('\n');
}
