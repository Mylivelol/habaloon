'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { MONTHS, currentPeriod, fmtDateTime, normKey } from '@/lib/dates';
import { buildReportText } from '@/lib/reportText';
import PeriodPicker from './PeriodPicker';
import WhatsAppSection from './WhatsAppSection';
import EmailSection from './EmailSection';
import { useToast } from './Toast';

export default function ReportView({ businesses }) {
  const notify = useToast();
  const [name, setName] = useState('');
  const [period, setPeriod] = useState(currentPeriod());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const business = businesses.find((b) => normKey(b.name) === normKey(name));

  const load = useCallback(async () => {
    if (!business) { setData(null); return; }
    setLoading(true);
    try {
      setData(await api(`/api/report?businessId=${business.id}&year=${period.year}&month=${period.month}`));
    } catch (e) { notify(e.message, 'err'); } finally { setLoading(false); }
  }, [business?.id, period.year, period.month, notify]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); }, [load]);

  const live = data && business && data.business.id === business.id ? data : null;
  const biz = live ? { ...live.business, ...business } : null;

  async function copy() {
    try { await navigator.clipboard.writeText(buildReportText({ ...live, business: biz })); notify('הדוח הועתק ללוח'); }
    catch { notify('ההעתקה נכשלה', 'err'); }
  }

  return (
    <div className="stack">
      <section className="card noprint">
        <h2>הפקת דוח חודשי</h2>
        <div className="row">
          <input list="rep-biz" placeholder="בחרו שם עסק…" value={name} onChange={(e) => setName(e.target.value)} />
          <datalist id="rep-biz">{businesses.map((b) => <option key={b.id} value={b.name} />)}</datalist>
          <PeriodPicker year={period.year} month={period.month} onChange={(p) => setPeriod((s) => ({ ...s, ...p }))} />
          {live && <>
            <button className="btn" onClick={copy}>העתקה כטקסט</button>
            <button className="btn" onClick={() => window.print()}>הדפסה</button>
          </>}
        </div>
        {name && !business && <p className="hint">העסק לא נמצא ברשימה – בחרו מההשלמה האוטומטית.</p>}
      </section>

      {!business && <p className="empty">בחרו עסק וחודש להצגת הדוח</p>}
      {business && loading && !live && <p className="hint">טוען דוח…</p>}

      {live && (
        <>
          <section className="card report-head">
            <h1>{biz.name} – {MONTHS[period.month - 1]} {period.year}</h1>
            <div className="meta2">
              <span>קבוצת ווצאפ: <b>{biz.whatsapp_group || '—'}</b></span>
              <span>אימייל: <b dir="ltr">{biz.email || '—'}</b></span>
            </div>
          </section>

          <section className="card">
            <h2>הצעות מחיר ({live.quotes.length})</h2>
            {live.quotes.length === 0 ? <p className="empty">לא נמצאו הצעות מחיר לחודש זה</p> : (
              <div className="tablewrap"><table>
                <thead><tr><th>#</th><th>סוכן</th><th>נתן הצעה</th><th>תוכן ההצעה</th><th>הוזן</th></tr></thead>
                <tbody>{live.quotes.map((q, i) => (
                  <tr key={q.id}><td>{i + 1}</td><td>{q.agent_name}</td><td>{q.quoted_by}</td><td className="content">{q.content}</td><td className="nowrap">{fmtDateTime(q.created_at)}</td></tr>
                ))}</tbody>
              </table></div>
            )}
          </section>

          <WhatsAppSection key={`${biz.id}-${period.year}-${period.month}`} business={biz} year={period.year} month={period.month}
            saved={live.whatsapp} onSaved={(row) => setData((d) => ({ ...d, whatsapp: row }))} />
          <EmailSection business={biz} year={period.year} month={period.month} emails={live.emails} reload={load} />
        </>
      )}
    </div>
  );
}
