'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { MONTHS, fmtDateTime } from '@/lib/dates';
import PeriodPicker from './PeriodPicker';
import Modal from './Modal';
import QuoteForm from './QuoteForm';
import { FOLLOWUP_RECIPIENTS } from '@/lib/followup';
import { useToast } from './Toast';

export default function QuotesList({ team, businesses, onChanged, refreshKey }) {
  const notify = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [period, setPeriod] = useState({ year: '', month: '' });
  const [by, setBy] = useState('');
  const [editing, setEditing] = useState(null);
  const [followup, setFollowup] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [sending, setSending] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q.trim()) sp.set('q', q.trim());
      if (period.year) sp.set('year', period.year);
      if (period.month) sp.set('month', period.month);
      if (by) sp.set('quoted_by', by);
      setRows(await api('/api/quotes?' + sp));
    } catch (e) {
      notify(e.message, 'err');
    } finally {
      setLoading(false);
    }
  }, [q, period, by, notify]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load, refreshKey]);

  async function remove(r) {
    if (!window.confirm(`למחוק את ההצעה ל"${r.business.name}" (סוכן: ${r.agent_name})?\nלא ניתן לבטל את הפעולה.`)) return;
    try {
      await api(`/api/quotes/${r.id}`, { method: 'DELETE' });
      notify('ההצעה נמחקה');
      load();
    } catch (e) { notify(e.message, 'err'); }
  }

  async function sendFollowup(r, name) {
    setSending(name);
    try {
      await api(`/api/quotes/${r.id}/followup`, { method: 'POST', data: { to: name } });
      notify(`ההצעה נשלחה ל${name} להמשך טיפול`);
      setViewing(null);
      setFollowup(null);
    } catch (e) { notify(e.message, 'err'); }
    finally { setSending(''); }
  }

  return (
    <div>
      <div className="filters">
        <input placeholder="חיפוש לפי שם עסק…" value={q} onChange={(e) => setQ(e.target.value)} />
        <PeriodPicker allowAll year={period.year} month={period.month} onChange={setPeriod} />
        <select value={by} onChange={(e) => setBy(e.target.value)} aria-label="נותן הצעה">
          <option value="">כל נותני ההצעות</option>
          {team.map((t) => <option key={t.id}>{t.name}</option>)}
        </select>
      </div>
      {loading ? <p className="hint">טוען…</p> : rows.length === 0 ? <p className="empty">לא נמצאו הצעות</p> : (
        <div className="tablewrap">
          <table>
            <thead><tr><th>עסק</th><th>סוכן</th><th>נתן הצעה</th><th>חודש</th><th>תוכן</th><th>הוזן</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.business.name}</b></td>
                  <td>{r.agent_name}</td>
                  <td>{r.quoted_by}</td>
                  <td>{MONTHS[r.month - 1]} {r.year}</td>
                  <td className="preview">
                    <div className="clamp">{r.content}</div>
                    <button className="linkbtn" onClick={() => setViewing(r)}>פתיחת ההצעה המלאה</button>
                  </td>
                  <td className="nowrap">{fmtDateTime(r.created_at)}</td>
                  <td className="nowrap">
                    <button className="btn small primary" onClick={() => setFollowup(r)}>המשך טיפול</button>{' '}
                    <button className="btn small" onClick={() => setViewing(r)}>פתיחה</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length >= 500 && <p className="hint">מוצגות 500 ההצעות האחרונות – צמצמו עם הסינון.</p>}
      {viewing && (
        <Modal title={viewing.business.name} onClose={() => setViewing(null)}>
          <div className="qmeta">
            <span><b>סוכן:</b> {viewing.agent_name}</span>
            <span><b>נתן הצעה:</b> {viewing.quoted_by}</span>
            <span><b>חודש:</b> {MONTHS[viewing.month - 1]} {viewing.year}</span>
            <span><b>הוזן:</b> {fmtDateTime(viewing.created_at)}</span>
          </div>
          <div className="qbody">{viewing.content}</div>
          <div className="actions">
            {FOLLOWUP_RECIPIENTS.map((p) => (
              <button key={p.email} className="btn primary" disabled={Boolean(sending)} onClick={() => sendFollowup(viewing, p.name)}>
                {sending === p.name ? 'שולח…' : `המשך טיפול – שליחה ל${p.name}`}
              </button>
            ))}
            <button className="btn" onClick={() => { const r = viewing; setViewing(null); setEditing(r); }}>עריכה</button>
            <button className="btn danger" onClick={() => { const r = viewing; setViewing(null); remove(r); }}>מחיקה</button>
          </div>
        </Modal>
      )}
      {followup && (
        <Modal title="המשך טיפול" onClose={() => setFollowup(null)}>
          <p>שליחת ההצעה ל&quot;{followup.business.name}&quot; (סוכן: {followup.agent_name}) להמשך טיפול. המייל יישלח מיד:</p>
          <div className="actions">
            {FOLLOWUP_RECIPIENTS.map((p) => (
              <button key={p.email} className="btn primary" disabled={Boolean(sending)} onClick={() => sendFollowup(followup, p.name)}>
                {sending === p.name ? 'שולח…' : `שליחה ל${p.name}`}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {editing && (
        <Modal title="עריכת הצעה" onClose={() => setEditing(null)}>
          <QuoteForm initial={editing} team={team} businesses={businesses}
            onCancel={() => setEditing(null)}
            onSaved={() => { setEditing(null); load(); onChanged(); }} />
        </Modal>
      )}
    </div>
  );
}
