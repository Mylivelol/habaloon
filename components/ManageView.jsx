'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { useToast } from './Toast';

function TeamManager({ team, reload }) {
  const notify = useToast();
  const [name, setName] = useState('');
  async function add(e) {
    e.preventDefault();
    if (!name.trim()) return notify('יש להזין שם', 'err');
    try { await api('/api/team', { method: 'POST', data: { name } }); setName(''); notify('איש הצוות נוסף'); reload(); }
    catch (ex) { notify(ex.message, 'err'); }
  }
  async function toggle(t) {
    if (t.active && !window.confirm(`להסיר את ${t.name} מרשימת נותני ההצעות? הצעות קודמות יישמרו.`)) return;
    try { await api(`/api/team/${t.id}`, { method: 'PATCH', data: { active: !t.active } }); reload(); }
    catch (ex) { notify(ex.message, 'err'); }
  }
  return (
    <section className="card">
      <h2>צוות – נותני הצעות מחיר</h2>
      <form className="row" onSubmit={add}>
        <input placeholder="שם איש צוות חדש" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn primary">הוספה</button>
      </form>
      <ul className="plain">
        {team.map((t) => (
          <li key={t.id} className={t.active ? '' : 'muted'}>
            <span>{t.name}{!t.active && ' (לא פעיל)'}</span>
            <button className={`btn small ${t.active ? 'danger' : ''}`} onClick={() => toggle(t)}>{t.active ? 'הסרה' : 'החזרה'}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}


function SettingsManager() {
  const notify = useToast();
  const [st, setSt] = useState(null);
  const [cid, setCid] = useState('');
  const [csec, setCsec] = useState('');
  const [pw, setPw] = useState({ current: '', next: '' });
  const load = useCallback(async () => {
    try { const d = await api('/api/settings'); setSt(d); setCid(d.google.clientId); } catch (e) { notify(e.message, 'err'); }
  }, [notify]);
  useEffect(() => { load(); }, [load]);

  async function saveGoogle(e) {
    e.preventDefault();
    try { await api('/api/settings', { method: 'PUT', data: { googleClientId: cid, googleClientSecret: csec } }); setCsec(''); notify('הגדרות Google נשמרו'); load(); }
    catch (ex) { notify(ex.message, 'err'); }
  }
  async function removeBox(m) {
    if (!window.confirm(`להסיר את התיבה ${m.email}? מיילים שכבר נשמרו בדוחות יישארו.`)) return;
    try { await api(`/api/mailboxes/${m.id}`, { method: 'DELETE' }); notify('התיבה הוסרה'); load(); }
    catch (ex) { notify(ex.message, 'err'); }
  }
  async function savePw(e) {
    e.preventDefault();
    try { await api('/api/settings/password', { method: 'POST', data: pw }); setPw({ current: '', next: '' }); notify('הסיסמה עודכנה'); load(); }
    catch (ex) { notify(ex.message, 'err'); }
  }
  if (!st) return <section className="card"><h2>הגדרות</h2><p className="hint">טוען…</p></section>;
  const ready = st.google.clientId && st.google.hasSecret;
  return (
    <section className="card">
      <h2>הגדרות – תיבות מייל של המשרד וסיסמה</h2>

      <h3>תיבות מייל מחוברות</h3>
      <p className="hint">בשליפה האפליקציה עוברת על כל התיבות ומאחדת מיילים כפולים. אפשר להוסיף כמה תיבות.</p>
      <ul className="plain">
        {st.mailboxes.length === 0 && <li className="muted">אין תיבה מחוברת עדיין.</li>}
        {st.mailboxes.map((m) => (
          <li key={m.id}><span dir="ltr">{m.email}</span><button className="btn small danger" onClick={() => removeBox(m)}>הסרה</button></li>
        ))}
      </ul>
      <div className="row" style={{ marginTop: '.6rem' }}>
        <a className={`btn primary ${ready ? '' : 'disabled'}`} href={ready ? '/api/gmail/connect' : undefined} onClick={(e) => { if (!ready) { e.preventDefault(); notify('קודם שמרו Client ID ו-Client Secret של Google', 'err'); } }}>
          חיבור תיבת מייל חדשה (Google)
        </a>
        <span className="hint">ייפתח חלון התחברות של Google. אחרי האישור התיבה נשמרת אוטומטית.</span>
      </div>

      <details style={{ marginTop: '1rem' }} open={!ready}>
        <summary>הגדרות חיבור Google (חד-פעמי)</summary>
        <form className="form" onSubmit={saveGoogle} style={{ marginTop: '.6rem' }}>
          <div className="grid2">
            <label>Client ID<input dir="ltr" value={cid} onChange={(e) => setCid(e.target.value)} /></label>
            <label>Client Secret<input dir="ltr" type="password" placeholder={st.google.hasSecret ? '•••••• (שמור – הזינו רק כדי להחליף)' : ''} value={csec} onChange={(e) => setCsec(e.target.value)} /></label>
          </div>
          <p className="hint">ב-Google Cloud Console, בהגדרות ה-OAuth client, יש להוסיף ל-Authorized redirect URIs את הכתובת: <b dir="ltr">{st.redirectUri}</b></p>
          <div><button className="btn">שמירת הגדרות Google</button></div>
        </form>
      </details>

      <h3 style={{ marginTop: '1.25rem' }}>סיסמת כניסה לצוות</h3>
      <p className="hint">{st.passwordFromApp ? 'הסיסמה מנוהלת מתוך האפליקציה.' : 'כרגע נעשה שימוש בסיסמה מקובץ .env. שמירת סיסמה חדשה כאן תחליף אותה.'}</p>
      <form className="row" onSubmit={savePw}>
        <input type="password" placeholder="סיסמה נוכחית" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
        <input type="password" placeholder="סיסמה חדשה (6 תווים לפחות)" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
        <button className="btn primary" disabled={!pw.current || !pw.next}>שמירת סיסמה</button>
      </form>
    </section>
  );
}

function AddBusiness({ reload }) {
  const notify = useToast();
  const [f, setF] = useState({ name: '', whatsapp_group: '', email: '' });
  const [busy, setBusy] = useState(false);
  async function add(e) {
    e.preventDefault();
    if (!f.name.trim()) return notify('יש להזין שם עסק', 'err');
    setBusy(true);
    try {
      await api('/api/businesses', { method: 'POST', data: f });
      setF({ name: '', whatsapp_group: '', email: '' });
      notify('העסק נוסף לרשימה');
      reload();
    } catch (ex) {
      notify(ex.message.includes('כבר קיימת') ? 'עסק בשם הזה כבר קיים ברשימה' : ex.message, 'err');
    } finally { setBusy(false); }
  }
  return (
    <form className="form" onSubmit={add} noValidate>
      <div className="grid3">
        <label>שם העסק *<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label>שם קבוצת ווצאפ<input value={f.whatsapp_group} onChange={(e) => setF({ ...f, whatsapp_group: e.target.value })} /></label>
        <label>אימייל העסק<input dir="ltr" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      </div>
      <div className="row end"><button className="btn primary" disabled={busy}>＋ הוספת עסק לרשימה</button></div>
    </form>
  );
}

function BusinessRow({ b, reload }) {
  const notify = useToast();
  const [f, setF] = useState({ name: b.name, whatsapp_group: b.whatsapp_group, email: b.email });
  const dirty = f.name !== b.name || f.whatsapp_group !== b.whatsapp_group || f.email !== b.email;
  async function save() {
    try { await api(`/api/businesses/${b.id}`, { method: 'PATCH', data: f }); notify('פרטי העסק עודכנו'); reload(); }
    catch (ex) { notify(ex.message, 'err'); }
  }
  async function remove() {
    if (!window.confirm(`למחוק לגמרי את העסק "${b.name}"?\nכל ההצעות, הודעות הווצאפ והמיילים של העסק יימחקו איתו.\nלא ניתן לבטל את הפעולה.`)) return;
    try { await api(`/api/businesses/${b.id}`, { method: 'DELETE' }); notify('העסק נמחק'); reload(); }
    catch (ex) { notify(ex.message, 'err'); }
  }
  return (
    <tr>
      <td><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></td>
      <td><input value={f.whatsapp_group} onChange={(e) => setF({ ...f, whatsapp_group: e.target.value })} /></td>
      <td><input dir="ltr" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></td>
      <td><button className="btn small primary" disabled={!dirty} onClick={save}>שמירה</button>{' '}<button className="btn small danger" onClick={remove}>מחיקה</button></td>
    </tr>
  );
}

export default function ManageView({ team, businesses, reloadTeam, reloadBusinesses }) {
  const [q, setQ] = useState('');
  const shown = businesses.filter((b) => b.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="stack">
      <SettingsManager />
      <TeamManager team={team} reload={reloadTeam} />
      <section className="card">
        <h2>רשימת עסקים – קבוצת ווצאפ ואימייל</h2>
        <p className="hint">עסק שמוגדר כאן מופיע בבחירה בטופס ההצעה, וקבוצת הווצאפ והאימייל שלו מתמלאים אוטומטית.</p>
        <AddBusiness reload={reloadBusinesses} />
        <h3 style={{ marginTop: '1rem' }}>עסקים קיימים ({businesses.length})</h3>
        <input placeholder="חיפוש עסק…" value={q} onChange={(e) => setQ(e.target.value)} />
        {shown.length === 0 ? <p className="empty">אין עסקים ברשימה עדיין. הוסיפו עסק בטופס למעלה.</p> : (
          <div className="tablewrap">
            <table>
              <thead><tr><th>שם העסק</th><th>קבוצת ווצאפ</th><th>אימייל</th><th /></tr></thead>
              <tbody>{shown.map((b) => <BusinessRow key={b.id + b.updated_at} b={b} reload={reloadBusinesses} />)}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
