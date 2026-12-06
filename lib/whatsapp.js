// פענוח ייצוא צ'אט של ווצאפ (.txt) - תומך בפורמט iOS ‏"[12/03/2025, 14:22:10] שם: הודעה"
// ובפורמט אנדרואיד ‏"12/03/2025, 14:22 - שם: הודעה" (כולל AM/PM וכיווני תאריך שונים).
const HEADER = /^\[?(\d{1,2})[./](\d{1,2})[./](\d{2,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s?[APap]\.?[Mm]\.?)?)\]?\s*(?:[-–]\s*)?(.*)$/;
const INVISIBLE = /[‎‏‪-‮  ]/g;

export function parseWhatsApp(text) {
  const rows = [];
  let current = null;
  for (const rawLine of text.replace(/\r/g, '').split('\n')) {
    const line = rawLine.replace(INVISIBLE, ' ').replace(/^\s+/, '');
    const m = HEADER.exec(line);
    if (m) {
      const rest = m[5];
      const idx = rest.indexOf(': ');
      current = {
        a: Number(m[1]), b: Number(m[2]), y: Number(m[3]), time: m[4].trim(),
        sender: idx > -1 ? rest.slice(0, idx).trim() : '',
        text: idx > -1 ? rest.slice(idx + 2) : rest,
      };
      rows.push(current);
    } else if (current) {
      current.text += '\n' + rawLine.replace(INVISIBLE, ' ');
    }
  }
  // זיהוי סדר יום/חודש: אם הערך הראשון גדול מ-12 => יום-חודש; אם השני => חודש-יום. ברירת מחדל: יום-חודש (ישראל)
  const mdy = rows.some((r) => r.b > 12) && !rows.some((r) => r.a > 12);
  const messages = rows.map((r) => ({
    day: mdy ? r.b : r.a,
    month: mdy ? r.a : r.b,
    year: r.y < 100 ? 2000 + r.y : r.y,
    time: r.time, sender: r.sender, text: r.text.replace(/\s+$/, ''),
  }));
  return messages;
}

export function filterByMonth(messages, year, month) {
  return messages.filter((m) => m.year === year && m.month === month);
}

const p2 = (n) => String(n).padStart(2, '0');
// פורמט אחיד לשמירה (ניתן לפענוח חוזר)
export function serialize(messages) {
  return messages
    .map((m) => `[${p2(m.day)}/${p2(m.month)}/${m.year}, ${m.time}] ${m.sender ? m.sender + ': ' : ''}${m.text}`)
    .join('\n');
}
