'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { currentPeriod, normKey } from '@/lib/dates';
import PeriodPicker from './PeriodPicker';
import { MONTHS } from '@/lib/dates';
import { useToast } from './Toast';

export default function QuoteForm({ team, businesses, initial, onSaved, onCancel }) {
  const notify = useToast();
  const edit = Boolean(initial);
  const [f, setF] = useState(() => {
    if (initial) {
      return {
        business_name: initial.business.name, whatsapp_group: initial.business.whatsapp_group,
        email: initial.business.email, agent_name: initial.agent_name, content: initial.content,
        quoted_by: initial.quoted_by, year: initial.year, month: initial.month,
      };
    }
    return { business_name: '', whatsapp_group: '', email: '', agent_name: '', content: '', quoted_by: '', ...currentPeriod() };
  });
  const [manualPeriod, setManualPeriod] = useState(edit); // בעריכה מציגים את החודש השמור; בהזנה חדשה - אוטומטי
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }));

  const activeTeam = team.filter((t) => t.active).map((t) => t.name);
  const options = f.quoted_by && !activeTeam.includes(f.quoted_by) ? [...activeTeam, f.quoted_by] : activeTeam;
  useEffect(() => {
    if (!f.quoted_by && activeTeam.length) set('quoted_by', activeTeam[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [team]);

  function onBusiness(name) {
    const match = businesses.find((b) => normKey(b.name) === normKey(name));
    setF((s) => ({
      ...s, business_name: name,
      ...(match ? { whatsapp_group: match.whatsapp_group, email: match.email } : {}),
    }));
  }

  async function submit(e) {
    e.preventDefault();
    setErr('');
    if (!f.business_name.trim() || !f.agent_name.trim() || !f.content.trim() || !f.quoted_by) {
      setErr('יש למלא: שם עסק, שם סוכן, תוכן ההצעה ומי נתן הצעה');
      return;
    }
    setBusy(true);
    try {
      // בהזנה חדשה (בלי שינוי ידני) החודש והשנה נקבעים לפי התאריך ברגע השמירה
      const data = manualPeriod ? f : { ...f, ...currentPeriod() };
      const saved = await api(edit ? `/api/quotes/${initial.id}` : '/api/quotes', { method: edit ? 'PUT' : 'POST', data });
      notify(edit ? 'ההצעה עודכנה' : 'ההצעה נשמרה');
      if (!edit) setF((s) => ({ ...s, agent_name: '', content: '' }));
      onSaved?.(saved);
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="form" noValidate>
      <div className="grid2">
        <label>שם הלקוח (העסק) *
          <input list="biz-list" value={f.business_name} onChange={(e) => onBusiness(e.target.value)} autoComplete="off" placeholder="התחילו להקליד לבחירה מהרשימה" />
          {f.business_name.trim() && !businesses.some((b) => normKey(b.name) === normKey(f.business_name)) && <span className="hint">עסק חדש – יתווסף לרשימה בשמירה</span>}
          <datalist id="biz-list">{businesses.map((b) => <option key={b.id} value={b.name} />)}</datalist>
        </label>
        <label>שם הסוכן *
          <input value={f.agent_name} onChange={(e) => set('agent_name', e.target.value)} />
        </label>
        <label>שם קבוצת ווצאפ של העסק
          <input value={f.whatsapp_group} onChange={(e) => set('whatsapp_group', e.target.value)} />
        </label>
        <label>אימייל העסק
          <input type="email" dir="ltr" value={f.email} onChange={(e) => set('email', e.target.value)} />
        </label>
        <label>מי נתן הצעת מחיר *
          <select value={f.quoted_by} onChange={(e) => set('quoted_by', e.target.value)}>
            {options.map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <div className="field">חודש ושנה
          {manualPeriod ? (
            <div className="row">
              <PeriodPicker year={f.year} month={f.month} onChange={(p) => setF((s) => ({ ...s, ...p }))} />
              {!edit && <button type="button" className="btn small" onClick={() => setManualPeriod(false)}>חזרה לאוטומטי</button>}
            </div>
          ) : (
            <div className="row">
              <b>{MONTHS[currentPeriod().month - 1]} {currentPeriod().year}</b>
              <span className="hint">(לפי התאריך של היום)</span>
              <button type="button" className="btn small" onClick={() => { setF((s) => ({ ...s, ...currentPeriod() })); setManualPeriod(true); }}>שינוי</button>
            </div>
          )}
        </div>
      </div>
      <label>תוכן ההצעה *
        <textarea rows={6} value={f.content} onChange={(e) => set('content', e.target.value)} />
      </label>
      {err && <div className="error" role="alert">{err}</div>}
      <div className="row end">
        {onCancel && <button type="button" className="btn ghost" onClick={onCancel}>ביטול</button>}
        <button className="btn primary" disabled={busy}>{busy ? 'שומר…' : edit ? 'שמירת שינויים' : 'שמירת הצעה'}</button>
      </div>
      {!edit && <p className="hint">שם הקבוצה והאימייל נשמרים על העסק ויופיעו אוטומטית בכל פעם שתבחרו אותו. תאריך ההזנה נשמר אוטומטית.</p>}
    </form>
  );
}
