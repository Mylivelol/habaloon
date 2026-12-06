import { createClient } from '@supabase/supabase-js';

let client;
export function db() {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new HttpError(500, 'חיבור מסד הנתונים לא מוגדר (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY ב-.env)');
    }
    // Next.js שומר תשובות fetch במטמון כברירת מחדל - מכבים כדי שהנתונים תמיד יהיו עדכניים
    client = createClient(url, key, {
      auth: { persistSession: false },
      global: { fetch: (u, o = {}) => fetch(u, { ...o, cache: 'no-store' }) },
    });
  }
  return client;
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
