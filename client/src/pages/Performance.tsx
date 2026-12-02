import { useState } from 'react';
import { Link } from 'react-router';
import { useApi } from '../hooks';
import type { Row, Stats } from './Dashboard';

const LEVELS = [['subjects', 'Subjects', 'subjectId'], ['chapters', 'Chapters', 'chapterId'], ['topics', 'Topics', 'topicId']] as const;

export default function Performance() {
  const { data: s, error } = useApi<Stats>('/stats');
  const [level, setLevel] = useState<(typeof LEVELS)[number]>(LEVELS[0]);
  const [onlyAttempted, setOnlyAttempted] = useState(true);
  if (error) return <p role="alert" className="text-wrong">{error}</p>;
  if (!s) return <p className="text-muted" role="status">Loading…</p>;
  const rows = (s[level[0]] as Row[]).filter(r => r.total > 0 && (!onlyAttempted || r.attempted > 0)).sort((a, b) => a.accuracy - b.accuracy || b.total - a.total);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="h1">Performance</h1>
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Level">
        {LEVELS.map(l => <button key={l[0]} role="tab" aria-selected={level === l} className={`btn ${level === l ? 'btn-primary' : ''}`} onClick={() => setLevel(l)}>{l[1]}</button>)}
        <label className="ml-auto flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyAttempted} onChange={e => setOnlyAttempted(e.target.checked)} /> Only areas I have attempted</label>
      </div>
      <div className="panel overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-line text-left text-muted">
            <tr><th className="p-3 font-medium">{level[1].slice(0, -1)}</th><th className="p-3 text-right font-medium">Questions</th><th className="p-3 text-right font-medium">Attempted</th><th className="p-3 text-right font-medium">Correct</th><th className="p-3 text-right font-medium">Incorrect</th><th className="w-48 p-3 font-medium">Accuracy</th><th className="p-3" /></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.length === 0 && <tr><td colSpan={7} className="p-4 text-muted">Nothing to show yet. Practise some questions first.</td></tr>}
            {rows.map(r => (
              <tr key={r.id}>
                <td className="p-3"><p className="font-medium">{r.name}</p>{r.parent && <p className="text-xs text-muted">{r.parent}</p>}</td>
                <td className="p-3 text-right tabular-nums">{r.total}</td><td className="p-3 text-right tabular-nums">{r.attempted}</td>
                <td className="p-3 text-right tabular-nums text-correct">{r.correct}</td><td className="p-3 text-right tabular-nums text-wrong">{r.incorrect}</td>
                <td className="p-3">
                  {r.attempted ? <div className="flex items-center gap-2"><div className="h-2 flex-1 overflow-hidden rounded-full bg-sunken"><div className={`h-full ${r.accuracy < 50 ? 'bg-wrong' : r.accuracy < 75 ? 'bg-brass' : 'bg-correct'}`} style={{ width: `${r.accuracy}%` }} /></div><span className="w-12 text-right tabular-nums">{r.accuracy}%</span></div> : <span className="text-muted">—</span>}
                </td>
                <td className="p-3 text-right">
                  <Link className="underline" to={`/practice?${level[2]}=${r.id}${r.incorrect ? '&progress=incorrect' : ''}&title=${encodeURIComponent(r.name)}`}>{r.incorrect ? 'Revise mistakes' : 'Practise'}</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">Red bars (below 50%) and brass bars (50–75%) mark the areas that need more revision.</p>
    </div>
  );
}
