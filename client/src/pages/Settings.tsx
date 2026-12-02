import { useState } from 'react';
import { api } from '../api';

export default function Settings() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme ?? 'light');
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();
  const apply = (t: string) => { setTheme(t); document.documentElement.dataset.theme = t; localStorage.setItem('theme', t); };
  const restore = async (file: File) => {
    if (!confirm('Restoring replaces all current progress with the backup. Continue?')) return;
    try {
      const r = await api.post<{ restoredAttempts: number; restoredStates: number; skipped: number }>('/backup/restore', JSON.parse(await file.text()));
      setMsg({ ok: true, text: `Restored ${r.restoredAttempts} attempts and ${r.restoredStates} question states${r.skipped ? `; ${r.skipped} entries skipped because their question is not in the bank` : ''}.` });
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
  };
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="h1">Settings</h1>
      <section className="panel p-5">
        <h2 className="h2">Profile</h2>
        <p className="mt-1 text-sm text-muted">This version runs on your computer for one person, so there is no login. Your progress is stored in the local PostgreSQL database, not in the browser.</p>
      </section>
      <section className="panel p-5">
        <h2 className="h2">Theme</h2>
        <div className="mt-2 flex gap-2" role="radiogroup" aria-label="Theme">
          {['light', 'dark'].map(t => <button key={t} role="radio" aria-checked={theme === t} className={`btn ${theme === t ? 'btn-primary' : ''}`} onClick={() => apply(t)}>{t === 'light' ? 'Light' : 'Dark'}</button>)}
        </div>
      </section>
      <section className="panel space-y-3 p-5">
        <h2 className="h2">Back up your progress</h2>
        <p className="text-sm text-muted">The backup holds every attempt, bookmark and revision mark. Questions are matched by year and question number, so it can be restored into a rebuilt database.</p>
        <a className="btn" href="/api/backup">Download backup</a>
        <div><label className="text-sm font-medium" htmlFor="restore">Restore from a backup file</label><br />
          <input id="restore" className="mt-1 text-sm" type="file" accept=".json" onChange={e => e.target.files?.[0] && restore(e.target.files[0])} /></div>
        {msg && <p role="alert" className={`text-sm ${msg.ok ? 'text-correct' : 'text-wrong'}`}>{msg.text}</p>}
      </section>
      <section className="panel p-5">
        <h2 className="h2">Import and export questions</h2>
        <p className="mt-1 text-sm text-muted">Use <a className="underline" href="/admin">Question admin</a> to import papers or export the bank as JSON or CSV.</p>
      </section>
    </div>
  );
}
