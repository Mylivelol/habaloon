import { db } from './db';
import { check } from './api';

export const nameKey = (n) => n.trim().replace(/\s+/g, ' ').toLowerCase();

// יוצר עסק חדש או מעדכן קיים (לפי שם). whatsapp/email מתעדכנים רק אם נשלחו.
export async function upsertBusiness({ name, whatsapp_group, email }) {
  const clean = name.trim().replace(/\s+/g, ' ');
  const key = nameKey(clean);
  const existing = check(await db().from('businesses').select('*').eq('name_key', key).maybeSingle());
  const now = new Date().toISOString();
  if (existing) {
    const patch = { updated_at: now };
    if (whatsapp_group !== undefined) patch.whatsapp_group = whatsapp_group;
    if (email !== undefined) patch.email = email;
    return check(await db().from('businesses').update(patch).eq('id', existing.id).select().single());
  }
  return check(
    await db().from('businesses')
      .insert({ name: clean, name_key: key, whatsapp_group: whatsapp_group || '', email: email || '' })
      .select().single()
  );
}
