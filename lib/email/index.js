import { HttpError } from '../server/db';
import { fetchMonthEmails as gmail } from './gmail';

// שכבת חיבור: להוספת ספק (למשל Microsoft Graph) יש להוסיף קובץ עם אותה חתימה ולהרחיב כאן.
export async function fetchEmails(args) {
  const provider = process.env.EMAIL_PROVIDER || 'gmail';
  if (provider === 'gmail') return gmail(args);
  throw new HttpError(501, `ספק האימייל "${provider}" אינו נתמך`);
}
