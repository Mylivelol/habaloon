import { MONTHS } from './dates';

// נמענים לכפתור "המשך טיפול" בהצעות. לשינוי כתובת – מעדכנים כאן.
export const FOLLOWUP_RECIPIENTS = [
  { name: 'יפית', email: 'yafit.habalon@gmail.com' },
  { name: 'אודי', email: 'udi.hanekuda@gmail.com' },
];

// נושא וגוף המייל להמשך טיפול
export function followupMessage(quote, recipient) {
  const business = quote.business?.name || '';
  const subject = `המשך טיפול – ${business} (${MONTHS[quote.month - 1]} ${quote.year})`;
  const body = [
    `שלום ${recipient.name},`,
    '',
    'ההצעה הבאה דורשת המשך טיפול:',
    `עסק: ${business}`,
    `סוכן: ${quote.agent_name}`,
    `נתן הצעה: ${quote.quoted_by}`,
    `חודש: ${MONTHS[quote.month - 1]} ${quote.year}`,
    '',
    'תוכן ההצעה:',
    quote.content,
  ].join('\n');
  return { subject, body: body + '\n\n— נשלח ממערכת הבלון: הצעות מחיר ודוחות' };
}
