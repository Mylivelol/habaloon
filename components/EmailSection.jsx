'use client';
import { useState } from 'react';
import { api } from '@/lib/client';
import { MONTHS, fmtDateTime, toLocalInput } from '@/lib/dates';
import Modal from './Modal';
import { useToast } from './Toast';

function EmailForm({ initial, business, year, month, onDone, onCancel }) {
  const notify = useToast();
  const pad = (n) => String(n).padStart(2, '0');
  const [f, setF] = useState({
    subject: initial?.subject || '', from_addr: initial?.from_addr || '', to_addr: initial?.to_addr ?? business.email,
    sent: initial ? toLocalInput(initial.sent_at) : `${year}-${pad(month)}-01T09:00`, body: initial?.body || initial?.snippet || '',
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!f.subject.trim()) return setErr('נושא המייל הוא חובה');
    if (!f.sent.startsWith(`${year}-${pad(month)}`)) return setErr(`התאריך חייב להיות ב${MONTHS[month - 1]} ${year}`);
    setBusy(true);
    try {
      const data = { subject: f.subject, from_addr: f.from_addr, to_addr: f.to_addr, body: f.body, sent_at: new Date(f.sent).toISOString(), businessId: business.id, year, month };
      await api(initial ? `/api/emails/${initial.id}` : '/api/emails', { method: initial ? 'PUT' : 'POST', data });
      notify('המייל נשמר'); onDone();
    } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  }
  return (
    <form className="form" onSubmit={submit} noValidate>
      <label>נושא *<input value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></label>
      <div className="grid2">
        <label>מאת<input dir="ltr" value={f.from_addr} onChange={(e) => setF({ ...f, from_addr: e.target.value })} /></label>
        <label>אל<input dir="ltr" value={f.to_addr} onChange={(e) => setF({ ...f, to_addr: e.target.value })} /></label>
      </div>
      <label>תאריך ושעה *<input type="datetime-local" value={f.sent} onChange={(e) => setF({ ...f, sent: e.target.value })} /></label>
      <label>תוכן / תקציר<textarea rows={6} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></label>
      {err && <div className="error" role="alert">{err}</div>}
      <div className="row end">
        <button type="button" className="btn ghost" onClick={onCancel}>ביטול</button>
        <button className="btn primary" disabled={busy}>שמירה</button>
      </div>
    </form>
  );
}

export default function EmailSection({ business, year, month, emails, reload }) {
  const notify = useToast();
  const [syncing, setSyncing] = useState(false);
  const [modal, setModal] = useState(null); // {initial?}
  const [open, setOpen] = useState({});

  async function sync() {
    if (!business.email) return notify('לעסק אין כתובת אימייל. הגדירו אותה בלשונית "ניהול".', 'err');
    setSyncing(true);
    try {
      const { fetched } = await api('/api/emails/sync', { method: 'POST', data: { businessId: business.id, year, month } });
      notify(fetched ? `נמצאו ${fetched} מיילים בחודש זה` : 'לא נמצאו מיילים לכתובת זו בחודש זה');
      reload();
    } catch (e) { notify(e.message, 'err'); } finally { setSyncing(false); }
  }
  async function remove(m) {
    if (!window.confirm(`למחוק את המייל "${m.subject}" מהדוח?`)) return;
    try { await api(`/api/emails/${m.id}`, { method: 'DELETE' }); reload(); } catch (e) { notify(e.message, 'err'); }
  }

  return (
    <section className="card">
      <div className="row between">
        <h2>אימיילים שנשלחו ל-<bdi dir="ltr">{business.email || '—'}</bdi> ({emails.length})</h2>
        <div className="row">
          <button className="btn small" onClick={() => setModal({})}>＋ הוספה ידנית</button>
          <button className="btn small primary" disabled={syncing} onClick={sync}>{syncing ? 'טוען…' : '⟳ טעינה / רענון מ-Gmail'}</button>
        </div>
      </div>
      {emails.length === 0 ? <p className="empty">אין מיילים שמורים לחודש זה. לחצו "טעינה / רענון".</p> : (
        <ul className="plain mails">
          {emails.map((m) => (
            <li key={m.id}>
              <div className="row between" onClick={() => setOpen((o) => ({ ...o, [m.id]: !o[m.id] }))} style={{ cursor: 'pointer' }}>
                <div>
                  <b>{m.subject}</b> {m.source === 'manual' && <span className="tag">ידני</span>}
                  <div className="hint"><bdi>{fmtDateTime(m.sent_at)}</bdi> · מאת: <bdi dir="ltr">{m.from_addr || '—'}</bdi> · אל: <bdi dir="ltr">{m.to_addr || '—'}</bdi></div>
                </div>
                <div className="nowrap" onClick={(e) => e.stopPropagation()}>
                  <button className="btn small" onClick={() => setModal({ initial: m })}>עריכה</button>{' '}
                  <button className="btn small danger" onClick={() => remove(m)}>מחיקה</button>
                </div>
              </div>
              <div className="pre excerpt" dir="auto">{open[m.id] ? (m.body || m.snippet) : m.snippet}</div>
            </li>
          ))}
        </ul>
      )}
      {modal && (
        <Modal title={modal.initial ? 'עריכת מייל' : 'הוספת מייל ידנית'} onClose={() => setModal(null)}>
          <EmailForm initial={modal.initial} business={business} year={year} month={month}
            onCancel={() => setModal(null)} onDone={() => { setModal(null); reload(); }} />
        </Modal>
      )}
    </section>
  );
}
