'use client';
import { useState } from 'react';

export default function Login() {
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
    if (res.ok) { window.location.href = '/'; return; }
    setErr((await res.json().catch(() => ({}))).error || 'שגיאה');
    setBusy(false);
  }
  return (
    <main className="login">
      <form className="card form" onSubmit={submit}>
        <img className="login-logo" src="/logo.png" alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        <p className="hint">הצעות מחיר ודוחות חודשיים</p>
        <label>סיסמת צוות<input type="password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {err && <div className="error" role="alert">{err}</div>}
        <button className="btn primary" disabled={busy || !password}>כניסה</button>
      </form>
    </main>
  );
}
