'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { ToastProvider, useToast } from '@/components/Toast';
import QuoteForm from '@/components/QuoteForm';
import QuotesList from '@/components/QuotesList';
import ReportView from '@/components/ReportView';
import ManageView from '@/components/ManageView';

const TABS = [
  ['new', 'הצעה חדשה'],
  ['quotes', 'הצעות'],
  ['report', 'דוח חודשי'],
  ['manage', 'ניהול'],
];

function App() {
  const notify = useToast();
  const [tab, setTab] = useState('new');
  const [team, setTeam] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [ready, setReady] = useState(false);
  const [bump, setBump] = useState(0);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('tab') && TABS.some(([k]) => k === q.get('tab'))) setTab(q.get('tab'));
    const g = q.get('gmail');
    if (g) {
      const msg = { ok: ['תיבת המייל חוברה בהצלחה'], denied: ['החיבור בוטל', 'err'], state: ['החיבור נכשל, נסו שוב', 'err'], notoken: ['Google לא החזיר הרשאה קבועה. נסו שוב ואשרו את כל ההרשאות', 'err'], nocreds: ['קודם שמרו Client ID ו-Client Secret של Google', 'err'], dberror: ['שמירת התיבה נכשלה', 'err'] }[g];
      if (msg) notify(msg[0], msg[1]);
      window.history.replaceState({}, '', '/');
    }
  }, [notify]);

  const loadTeam = useCallback(async () => { try { setTeam(await api('/api/team')); } catch (e) { notify(e.message, 'err'); } }, [notify]);
  const loadBiz = useCallback(async () => { try { setBusinesses(await api('/api/businesses')); } catch (e) { notify(e.message, 'err'); } }, [notify]);

  useEffect(() => { Promise.all([loadTeam(), loadBiz()]).then(() => setReady(true)); }, [loadTeam, loadBiz]);

  async function logout() { await api('/api/logout', { method: 'POST' }); window.location.href = '/login'; }

  return (
    <>
      <header className="top noprint">
        <div className="brand"><img src="/logo.png" alt="" onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement.textContent = 'הבלון'; }} /></div>
        <nav>
          {TABS.map(([k, label]) => (
            <button key={k} className={tab === k ? 'tab active' : 'tab'} onClick={() => setTab(k)}>{label}</button>
          ))}
        </nav>
        <button className="btn ghost" onClick={logout}>יציאה</button>
      </header>
      <main className="wrap">
        {!ready ? <p className="hint">טוען…</p> : (
          <>
            {tab === 'new' && (
              <section className="card">
                <h2>הזנת הצעת מחיר חדשה</h2>
                <QuoteForm team={team} businesses={businesses} onSaved={() => { loadBiz(); setBump((n) => n + 1); }} />
              </section>
            )}
            {tab === 'quotes' && <section className="card"><h2>הצעות שהוזנו</h2><QuotesList team={team} businesses={businesses} refreshKey={bump} onChanged={loadBiz} /></section>}
            {tab === 'report' && <ReportView businesses={businesses} />}
            {tab === 'manage' && <ManageView team={team} businesses={businesses} reloadTeam={loadTeam} reloadBusinesses={loadBiz} />}
          </>
        )}
      </main>
    </>
  );
}

export default function Page() {
  return <ToastProvider><App /></ToastProvider>;
}
