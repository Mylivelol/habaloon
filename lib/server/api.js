import { NextResponse } from 'next/server';
import { HttpError } from './db';

export const ok = (data, status = 200) => NextResponse.json(data, { status });

// עטיפה אחידה: תופסת שגיאות ומחזירה הודעה ברורה בעברית
export function handle(fn) {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      console.error(e);
      return NextResponse.json({ error: e?.message || 'שגיאה לא צפויה בשרת' }, { status: 500 });
    }
  };
}

export async function body(req) {
  try {
    return await req.json();
  } catch {
    throw new HttpError(400, 'גוף הבקשה אינו JSON תקין');
  }
}

// נזרקת על שגיאת Supabase
export function check({ data, error }, fallback = 'שגיאת מסד נתונים') {
  if (error) {
    if (error.code === '23505') throw new HttpError(409, 'רשומה כזו כבר קיימת');
    throw new HttpError(500, `${fallback}: ${error.message}`);
  }
  return data;
}

export const str = (v) => (typeof v === 'string' ? v.trim() : '');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function reqString(v, label) {
  const s = str(v);
  if (!s) throw new HttpError(400, `השדה "${label}" הוא חובה`);
  return s;
}
export function optEmail(v) {
  // כמה כתובות לאותו עסק: מופרדות בפסיק / נקודה-פסיק / רווח / שורה חדשה
  const list = [...new Set(str(v).split(/[,;\s]+/).map((x) => x.trim()).filter(Boolean))];
  const bad = list.find((x) => !EMAIL_RE.test(x));
  if (bad) throw new HttpError(400, `כתובת האימייל אינה תקינה: ${bad}`);
  return list.join(', ');
}
export function period(b) {
  const year = Number(b.year);
  const month = Number(b.month);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new HttpError(400, 'שנה לא תקינה');
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new HttpError(400, 'חודש לא תקין');
  return { year, month };
}
