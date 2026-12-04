import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api, EXAMS, examLabel, paperName, type PaperRow, type Question, type QState, type Subject } from '../api';
import { useApi } from '../hooks';
import QuestionCard from '../components/QuestionCard';

const PROGRESS = [['all', 'All'], ['unattempted', 'Unattempted'], ['attempted', 'Attempted'], ['correct', 'Correct'], ['incorrect', 'Incorrect'], ['bookmarked', 'Bookmarked'], ['revision', 'Revision list'], ['review', 'Marked for review']] as const;
const VERIF = [['', 'Any status'], ['OFFICIALLY_VERIFIED', 'Officially verified'], ['INDEPENDENTLY_VERIFIED', 'Independently verified'], ['NEEDS_REVIEW', 'Needs review'], ['DISPUTED', 'Disputed']] as const;
const FILTER_KEYS = ['subjectId', 'chapterId', 'topicId', 'exam', 'paperId', 'year', 'number', 'q', 'progress', 'verification', 'random', 'limit'];

export default function Practice({ search = false }: { search?: boolean }) {
  const [params, setParams] = useSearchParams();
  const { data: tax } = useApi<Subject[]>('/taxonomy');
  const { data: papers } = useApi<PaperRow[]>('/years');
  const years = [...new Set((papers ?? []).map(p => p.year))];
  const query = useMemo(() => {
    const p = new URLSearchParams();
    for (const k of FILTER_KEYS) { const v = params.get(k); if (v) p.set(k, v); }
    if (!p.has('limit')) p.set('limit', '500');
    return p.toString();
  }, [params]);
  const [items, setItems] = useState<Question[]>();
  const [total, setTotal] = useState(0);
  const [err, setErr] = useState<string>();
  const [i, setI] = useState(0);
  const [text, setText] = useState(params.get('q') ?? '');

  useEffect(() => {
    if (search && !params.get('q') && !params.get('year') && !params.get('exam') && !params.get('paperId') && !params.get('subjectId') && !params.get('number')) { setItems([]); setTotal(0); return; }
    setItems(undefined); setErr(undefined); setI(0);
    api.get<{ total: number; items: Question[] }>(`/questions?${query}`).then(r => { setItems(r.items); setTotal(r.total); }, e => setErr(e.message));
  }, [query, search]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v); else p.delete(k);
    if (k === 'subjectId') { p.delete('chapterId'); p.delete('topicId'); }
    if (k === 'chapterId') p.delete('topicId');
    setParams(p);
  };
  const subj = tax?.find(s => String(s.id) === params.get('subjectId'));
  const chap = subj?.chapters.find(c => String(c.id) === params.get('chapterId'));
  const updateState = (idx: number, s: QState) => setItems(list => list?.map((q, j) => (j === idx ? { ...q, state: s } : q)));
  const title = params.get('title') ?? (search ? 'Search questions' : 'Practice');
  const q = items?.[i];

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="h1">{title}</h1>

      <form className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2 lg:grid-cols-4" onSubmit={e => { e.preventDefault(); set('q', text.trim()); }} aria-label="Filters">
        <div className="flex gap-2 sm:col-span-2">
          <label className="sr-only" htmlFor="q">Search text</label>
          <input id="q" className="field" placeholder="Search question text, topic, chapter or subject" value={text} onChange={e => setText(e.target.value)} />
          <button className="btn" type="submit">Search</button>
        </div>
        <Select label="Exam" value={params.get('exam') ?? ''} onChange={v => set('exam', v)} options={[['', 'All exams'], ...EXAMS.map(e => [e, examLabel(e)] as const)]} />
        <Select label="Year" value={params.get('year') ?? ''} onChange={v => set('year', v)} options={[['', 'All years'], ...years.map(y => [String(y), String(y)] as const)]} />
        {params.get('paperId') && <button type="button" className="btn text-sm" onClick={() => { const p = new URLSearchParams(params); p.delete('paperId'); p.delete('title'); setParams(p); }}>
          Clear paper: {(() => { const pp = papers?.find(p => String(p.id) === params.get('paperId')); return pp ? paperName(pp.exam, pp.year) : '…'; })()}</button>}
        <label className="flex items-center gap-2 text-sm"><span className="sr-only">Question number</span>
          <input className="field" inputMode="numeric" placeholder="Question no." defaultValue={params.get('number') ?? ''} onBlur={e => set('number', e.target.value.replace(/\D/g, ''))} />
        </label>
        <Select label="Subject" value={params.get('subjectId') ?? ''} onChange={v => set('subjectId', v)} options={[['', 'All subjects'], ...(tax ?? []).map(s => [String(s.id), `${s.name} (${s.count})`] as const)]} />
        <Select label="Chapter" value={params.get('chapterId') ?? ''} onChange={v => set('chapterId', v)} disabled={!subj} options={[['', 'All chapters'], ...(subj?.chapters ?? []).map(c => [String(c.id), `${c.name} (${c.count})`] as const)]} />
        <Select label="Topic" value={params.get('topicId') ?? ''} onChange={v => set('topicId', v)} disabled={!chap} options={[['', 'All topics'], ...(chap?.topics ?? []).map(t => [String(t.id), `${t.name} (${t.count})`] as const)]} />
        <div className="grid grid-cols-2 gap-2">
          <Select label="Progress" value={params.get('progress') ?? 'all'} onChange={v => set('progress', v === 'all' ? '' : v)} options={PROGRESS} />
          <Select label="Verification status" value={params.get('verification') ?? ''} onChange={v => set('verification', v)} options={VERIF} />
        </div>
      </form>

      {err && <p role="alert" className="mt-6 text-wrong">{err}</p>}
      {!items && !err && <p className="mt-6 text-muted" role="status">Loading questions…</p>}
      {items && items.length === 0 && (
        <div className="panel mt-6 p-6">
          <p className="font-semibold">{search ? 'Enter a search term or choose a year or subject.' : 'No questions match these filters.'}</p>
          {!search && <p className="mt-1 text-sm text-muted">The bank only holds questions extracted from the original UPSC papers. See <Link className="underline" to="/coverage">research coverage</Link> for which years are in so far.</p>}
        </div>
      )}

      {items && q && (
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_15rem]">
          <QuestionCard key={q.id} q={q} index={i} total={items.length} mode={params.get('title') ?? 'practice'}
            onPrev={() => setI(x => Math.max(0, x - 1))} onNext={() => setI(x => Math.min(items.length - 1, x + 1))} onChange={s => updateState(i, s)} />
          <aside aria-label="Question palette" className="lg:sticky lg:top-6 lg:self-start">
            <p className="mb-2 text-sm text-muted">{total > items.length ? `Showing ${items.length} of ${total}` : `${items.length} question${items.length > 1 ? 's' : ''}`}</p>
            <ol className="grid grid-cols-8 gap-1.5 lg:grid-cols-6">
              {items.map((x, j) => {
                const tone = x.state?.lastIsCorrect === true ? 'bg-correct text-surface border-correct' : x.state?.lastIsCorrect === false ? 'bg-wrong text-surface border-wrong' : x.state?.draftSelected ? 'bg-ink/15' : '';
                return (
                  <li key={x.id}>
                    <button onClick={() => setI(j)} aria-current={j === i} aria-label={`Question ${j + 1}${x.state?.markedForReview ? ', marked for review' : ''}`}
                      className={`relative grid size-8 place-items-center rounded-full border text-xs tabular-nums ${tone} ${j === i ? 'ring-2 ring-olive ring-offset-1 ring-offset-paper' : 'border-line'}`}>
                      {j + 1}
                      {(x.state?.markedForReview || x.state?.bookmarked) && <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-brass" />}
                    </button>
                  </li>
                );
              })}
            </ol>
            <p className="mt-3 text-xs text-muted">Green: last answered correctly. Red: last answered incorrectly. Dot: bookmarked or marked for review.</p>
          </aside>
        </div>
      )}
    </div>
  );
}

export function Select({ label, value, onChange, options, disabled }: { label: string; value: string; onChange: (v: string) => void; options: readonly (readonly [string, string])[]; disabled?: boolean }) {
  return (
    <label className="block text-sm"><span className="sr-only">{label}</span>
      <select className="field" value={value} disabled={disabled} onChange={e => onChange(e.target.value)} aria-label={label}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}
