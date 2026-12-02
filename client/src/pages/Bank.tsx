import { Link } from 'react-router';
import { useApi } from '../hooks';
import type { Subject } from '../api';

export default function Bank() {
  const { data, error } = useApi<Subject[]>('/taxonomy');
  if (error) return <p role="alert" className="text-wrong">{error}</p>;
  if (!data) return <p className="text-muted" role="status">Loading…</p>;
  const p = (k: string, id: number, t: string) => `/practice?${k}=${id}&title=${encodeURIComponent(t)}`;
  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="h1">Question bank</h1>
      <p className="mt-1 text-sm text-muted">Pick a subject, chapter or topic to practise. Numbers show how many original PYQs are tagged there.</p>
      <div className="mt-6 space-y-3">
        {data.map(s => (
          <details key={s.id} className="panel group" open={s.count > 0}>
            <summary className="flex cursor-pointer items-center justify-between p-4">
              <span className="font-semibold">{s.name}</span>
              <span className="flex items-center gap-3 text-sm text-muted"><span className="tabular-nums">{s.count} questions</span>
                {s.count > 0 && <Link className="btn" to={p('subjectId', s.id, s.name)} onClick={e => e.stopPropagation()}>Practise subject</Link>}</span>
            </summary>
            <div className="grid gap-x-6 gap-y-4 border-t border-line p-4 sm:grid-cols-2">
              {s.chapters.map(c => (
                <div key={c.id}>
                  <Link className={`font-medium ${c.count ? 'underline-offset-2 hover:underline' : 'pointer-events-none text-muted'}`} to={p('chapterId', c.id, `${s.name} › ${c.name}`)}>{c.name} <span className="text-sm font-normal text-muted">({c.count})</span></Link>
                  <ul className="mt-1 flex flex-wrap gap-1.5">
                    {c.topics.map(t => (
                      <li key={t.id}>
                        {t.count ? <Link to={p('topicId', t.id, `${c.name} › ${t.name}`)} className="inline-block rounded border border-line px-2 py-0.5 text-xs hover:border-olive">{t.name} <span className="text-muted">{t.count}</span></Link>
                          : <span className="inline-block rounded px-2 py-0.5 text-xs text-muted/70">{t.name}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
