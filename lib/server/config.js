import { db } from './db';

// הגדרות שנשמרות במסד הנתונים (טבלת settings). אם הטבלה עדיין לא קיימת - מתעלמים וחוזרים לערכי .env
export async function getSetting(key) {
  try {
    const { data, error } = await db().from('settings').select('value').eq('key', key).maybeSingle();
    if (error) return null;
    return data?.value ?? null;
  } catch { return null; }
}

export async function setSetting(key, value) {
  const q = db().from('settings');
  const { error } = value ? await q.upsert({ key, value, updated_at: new Date().toISOString() }) : await q.delete().eq('key', key);
  if (error) throw new Error(`שמירת הגדרה נכשלה: ${error.message}`);
}

export async function googleCreds() {
  const id = (await getSetting('google_client_id')) || process.env.GOOGLE_CLIENT_ID || '';
  const secret = (await getSetting('google_client_secret')) || process.env.GOOGLE_CLIENT_SECRET || '';
  return { id, secret };
}
