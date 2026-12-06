'use client';
import { useMemo, useRef, useState } from 'react';
import { api } from '@/lib/client';
import { MONTHS } from '@/lib/dates';
import { parseWhatsApp, filterByMonth, serialize } from '@/lib/whatsapp';
import { useToast } from './Toast';

const MAX_FILE = 5 * 1024 * 1024;

export default function WhatsAppSection({ business, year, month, saved, onSaved }) {
  const notify = useToast();
  const fileRef = useRef(null);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');
  const [source, setSource] = useState('paste');
  const [fileName, setFileName] = useState('');
  const [onlyMonth, setOnlyMonth] = useState(true);
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const content = saved?.content || '';
  const parsed = useMemo(() => parseWhatsApp(content), [content]);

  function startEdit() { setText(content); setSource(saved?.source || 'paste'); setFileName(saved?.file_name || ''); setInfo(''); setEditing(true); }

  function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/\.txt$/i.test(file.name) && file.type !== 'text/plain') return notify('יש להעלות קובץ טקסט (.txt) של ייצוא צ\'אט', 'err');
    if (file.size > MAX_FILE) return notify('הקובץ גדול מדי (מעל 5MB)', 'err');
    const reader = new FileReader();
    reader.onerror = () => notify('קריאת הקובץ נכשלה', 'err');
    reader.onload = () => { setSource('upload'); setFileName(file.name); applyRaw(String(reader.result), onlyMonth); setRaw(String(reader.result)); };
    reader.readAsText(file, 'utf-8');
  }

  // שומרים את הטקסט הגולמי כדי שאפשר יהיה להחליף את מתג הסינון בלי להעלות שוב
  const [raw, setRaw] = useState('');
  function applyRaw(r, filter) {
    const all = parseWhatsApp(r);
    if (all.length === 0) { setText(r); setInfo('לא זוהה פורמט תאריכים של ווצאפ - נטען הטקסט המלא כפי שהוא.'); return; }
    if (!filter) { setText(serialize(all)); setInfo(`נטענו ${all.length} הודעות (כל התקופה).`); return; }
    const sel = filterByMonth(all, year, month);
    if (sel.length === 0) { setText(''); setInfo(`בקובץ ${all.length} הודעות, אך אין בהן הודעות מ${MONTHS[month - 1]} ${year}. בטלו את הסינון כדי לטעון הכול.`); return; }
    setText(serialize(sel)); setInfo(`נבחרו ${sel.length} הודעות מ${MONTHS[month - 1]} ${year} (מתוך ${all.length} בקובץ).`);
  }
  function toggleFilter(v) { setOnlyMonth(v); if (raw) applyRaw(raw, v); }

  async function save() {
    setBusy(true);
    try {
      const row = await api('/api/whatsapp', { method: 'PUT', data: { businessId: business.id, year, month, content: text, source, fileName } });
      notify('הודעות הווצאפ נשמרו'); setEditing(false); onSaved(row);
    } catch (e) { notify(e.message, 'err'); } finally { setBusy(false); }
  }

  return (
    <section className="card">
      <div className="row between">
        <h2>הודעות ווצאפ{business.whatsapp_group ? ` – ${business.whatsapp_group}` : ''}</h2>
        {!editing && <button className="btn small" onClick={startEdit}>{content ? 'עריכה / החלפה' : 'הוספת הודעות'}</button>}
      </div>
      {!business.whatsapp_group && <p className="hint">לא הוגדר שם קבוצת ווצאפ לעסק (ניתן להגדיר בלשונית "ניהול").</p>}

      {editing ? (
        <div className="stack">
          <div className="row">
            <button className="btn" onClick={() => fileRef.current?.click()}>📎 העלאת קובץ ייצוא (.txt)</button>
            <input ref={fileRef} type="file" accept=".txt,text/plain" hidden onChange={onFile} />
            <label className="check"><input type="checkbox" checked={onlyMonth} onChange={(e) => toggleFilter(e.target.checked)} /> סינון להודעות {MONTHS[month - 1]} {year} בלבד</label>
            {fileName && <span className="hint">קובץ: {fileName}</span>}
          </div>
          {info && <div className="note">{info}</div>}
          <textarea rows={12} dir="auto" placeholder="או הדביקו כאן ייצוא צ'אט / כתבו סיכום וידני…" value={text}
            onChange={(e) => { setText(e.target.value); if (source === 'upload' && !raw) setSource('paste'); }} />
          <div className="row end">
            <button className="btn ghost" onClick={() => setEditing(false)}>ביטול</button>
            <button className="btn primary" disabled={busy} onClick={save}>{busy ? 'שומר…' : 'שמירה'}</button>
          </div>
        </div>
      ) : !content.trim() ? (
        <p className="empty">לא נשמרו הודעות ווצאפ לחודש זה</p>
      ) : parsed.length > 0 ? (
        <div className="chat">
          {parsed.map((m, i) => (
            <div key={i} className="msg">
              <div className="meta">{m.day}/{m.month}/{m.year} {m.time}{m.sender ? ` · ${m.sender}` : ''}</div>
              <div dir="auto" className="pre">{m.text}</div>
            </div>
          ))}
        </div>
      ) : <div className="pre box" dir="auto">{content}</div>}
    </section>
  );
}
