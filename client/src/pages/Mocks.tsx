import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { api, paperName, type Letter, type PaperRow, type Question } from '../api';
import { useApi } from '../hooks';
import { QuestionText } from '../components/QuestionCard';

type MockAttempt = { id: number; startedAt: string; submittedAt: string | null; score: number | null; correct: number | null; incorrect: number | null; unanswered: number | null };
type Mock = { id: number; title: string; year: number | null; durationMinutes: number; marksPerQuestion: number; negativeMarkFraction: number; _count: { questions: number }; attempts: MockAttempt[] };
type Responses = Record<string, { selected?: Letter | null; review?: boolean }>;
type MockQ = Question & { position: number };
type AttemptDetail = MockAttempt & { responses: Responses; mockTest: Omit<Mock, '_count' | 'attempts'> & { questions: MockQ[] } };

export function MockList() {
  const { data, error, reload } = useApi<Mock[]>('/mocks');
  const { data: papers } = useApi<PaperRow[]>('/years');
  const [params] = useSearchParams();
  // '' = mixed CAPF mock, 'mix:CDS' / 'mix:CSE' = mixed mock of one exam, a number = a full paper
  const [choice, setChoice] = useState(params.get('paperId') ?? '');
  const [err, setErr] = useState<string>();
  const nav = useNavigate();
  const create = async () => {
    setErr(undefined);
    try {
      const m = await api.post<{ id: number }>('/mocks', choice.startsWith('mix:') ? { exam: choice.slice(4), size: choice === 'mix:CSE' ? 100 : 120 } : choice ? { paperId: Number(choice) } : { exam: 'CAPF', size: 125 });
      const a = await api.post<{ id: number }>(`/mocks/${m.id}/attempts`);
      nav(`/mocks/run/${a.id}`);
    } catch (e) { setErr((e as Error).message); reload(); }
  };
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="h1">Mock tests</h1>
      <section className="panel p-5">
        <h2 className="h2">Start a new mock</h2>
        <p className="mt-1 text-sm text-muted">A full paper uses that sitting's actual questions and its own marking scheme. A mixed mock draws questions across years of one exam (125 for CAPF, 120 for CDS GK, 100 for CSE Prelims) and uses that exam's latest marking scheme. Only questions with a known answer are included, and dropped questions are left out.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <select className="field max-w-xs" value={choice} onChange={e => setChoice(e.target.value)} aria-label="Paper">
            <option value="">Mixed CAPF mock (125 questions)</option>
            {papers?.some(p => p.exam.startsWith('CDS')) && <option value="mix:CDS">Mixed CDS GK mock (120 questions)</option>}
            {papers?.some(p => p.exam === 'CSE') && <option value="mix:CSE">Mixed CSE Prelims GS I mock (100 questions)</option>}
            {papers?.map(p => <option key={p.id} value={p.id}>{paperName(p.exam, p.year)} full paper ({p.questions} questions)</option>)}
          </select>
          <button className="btn btn-primary" onClick={create}>Start mock test</button>
        </div>
        {err && <p role="alert" className="mt-2 text-sm text-wrong">{err}</p>}
      </section>
      {error && <p role="alert" className="text-wrong">{error}</p>}
      <section>
        <h2 className="h2 mb-2">Your mock tests</h2>
        {!data?.length ? <p className="text-sm text-muted">None yet.</p> : (
          <ul className="panel divide-y divide-line">
            {data.map(m => (
              <li key={m.id} className="p-4">
                <p className="font-medium">{m.title}</p>
                <p className="text-sm text-muted">{m._count.questions} questions, {m.durationMinutes} min, {m.marksPerQuestion} marks each, −{+(m.marksPerQuestion * m.negativeMarkFraction).toFixed(2)} per wrong answer</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {m.attempts.map(a => (
                    <li key={a.id} className="flex gap-3">
                      <span className="text-muted">{new Date(a.startedAt).toLocaleString()}</span>
                      {a.submittedAt ? <Link className="underline" to={`/mocks/result/${a.id}`}>Score {a.score} ({a.correct} right, {a.incorrect} wrong)</Link> : <Link className="underline" to={`/mocks/run/${a.id}`}>Resume</Link>}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function MockRun() {
  const { id } = useParams();
  const nav = useNavigate();
  const { data, error } = useApi<AttemptDetail>(`/mock-attempts/${id}`);
  const [resp, setResp] = useState<Responses>({});
  const [i, setI] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [saveErr, setSaveErr] = useState<string>();
  const saveTimer = useRef<number>(undefined);
  const submitting = useRef(false);

  useEffect(() => { if (data) { if (data.submittedAt) nav(`/mocks/result/${id}`, { replace: true }); setResp(data.responses ?? {}); } }, [data]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  const endsAt = data ? new Date(data.startedAt).getTime() + data.mockTest.durationMinutes * 60_000 : 0;
  const left = Math.max(0, Math.round((endsAt - now) / 1000));

  const submit = async (auto = false) => {
    if (submitting.current) return;
    const unanswered = data!.mockTest.questions.filter(q => !resp[q.id]?.selected).length;
    if (!auto && !confirm(`Submit the test?${unanswered ? ` ${unanswered} question(s) are unanswered.` : ''}`)) return;
    submitting.current = true;
    try { await api.post(`/mock-attempts/${id}/submit`, { responses: resp }); nav(`/mocks/result/${id}`); }
    catch (e) { submitting.current = false; setSaveErr((e as Error).message); }
  };
  useEffect(() => { if (data && !data.submittedAt && left === 0) void submit(true); }, [left, data]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = (qid: number, patch: Responses[string]) => {
    const next = { ...resp, [qid]: { ...resp[qid], ...patch } };
    setResp(next);
    clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => api.put(`/mock-attempts/${id}`, { responses: next }).then(() => setSaveErr(undefined), e => setSaveErr(`Not saved: ${e.message}`)), 400);
  };

  if (error) return <p role="alert" className="text-wrong">{error}</p>;
  if (!data) return <p className="text-muted" role="status">Loading test…</p>;
  const qs = data.mockTest.questions, q = qs[i], r = resp[q.id] ?? {};
  const answered = qs.filter(x => resp[x.id]?.selected).length, review = qs.filter(x => resp[x.id]?.review).length;
  const mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0');

  return (
    <div className="mx-auto max-w-6xl">
      <div className="sticky top-0 z-10 -mx-4 mb-4 flex flex-wrap items-center gap-4 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
        <h1 className="font-semibold">{data.mockTest.title}</h1>
        <span className="flex-1" />
        <span className="text-sm text-muted">{answered} answered, {qs.length - answered} unanswered, {review} for review</span>
        <span role="timer" aria-label="Time left" className={`rounded-md px-2.5 py-1 font-semibold tabular-nums ${left < 300 ? 'bg-wrong-soft text-wrong' : 'bg-sunken'}`}>{mm}:{ss}</span>
        <button className="btn btn-primary" onClick={() => submit()}>Submit test</button>
      </div>
      {saveErr && <p role="alert" className="mb-3 text-sm text-wrong">{saveErr}</p>}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <article className="panel p-5 sm:p-7">
          <p className="mb-3 text-sm font-semibold">Question {i + 1} <span className="font-normal text-muted">(from {paperName(q.exam, q.year)}, Q{q.number})</span></p>
          <QuestionText text={q.text} />
          {q.hasFigure && <p className="mt-3 rounded bg-brass-soft px-3 py-2 text-sm text-brass">This question has a figure in the original paper.</p>}
          <fieldset className="mt-5 min-w-0 space-y-2.5"><legend className="sr-only">Options</legend>
            {(['A', 'B', 'C', 'D'] as Letter[]).map(l => (
              <label key={l} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${r.selected === l ? 'border-ink bg-sunken' : 'border-line hover:border-ink/30'}`}>
                <input type="radio" className="sr-only" name={`m${q.id}`} checked={r.selected === l} onChange={() => update(q.id, { selected: l })} />
                <span className={`bubble ${r.selected === l ? 'border-ink bg-ink text-paper' : ''}`} aria-hidden>{l}</span>
                <span className="pt-1 font-serif leading-relaxed">{q.options[l]}</span>
              </label>
            ))}
          </fieldset>
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="btn" onClick={() => update(q.id, { selected: null })} disabled={!r.selected}>Clear response</button>
            <button className={`btn ${r.review ? 'border-brass text-brass' : ''}`} aria-pressed={!!r.review} onClick={() => update(q.id, { review: !r.review })}>{r.review ? 'Marked for review' : 'Mark for review'}</button>
            <span className="flex-1" />
            <button className="btn" disabled={i === 0} onClick={() => setI(i - 1)}>Previous</button>
            <button className="btn" disabled={i === qs.length - 1} onClick={() => setI(i + 1)}>Next</button>
          </div>
        </article>
        <aside aria-label="Question palette" className="lg:sticky lg:top-20 lg:self-start">
          <ol className="grid grid-cols-8 gap-1.5 lg:grid-cols-6">
            {qs.map((x, j) => {
              const rr = resp[x.id];
              return (
                <li key={x.id}><button onClick={() => setI(j)} aria-current={j === i} aria-label={`Question ${j + 1}${rr?.selected ? ', answered' : ''}${rr?.review ? ', marked for review' : ''}`}
                  className={`relative grid size-8 place-items-center rounded-full border text-xs tabular-nums ${rr?.selected ? 'border-ink bg-ink text-paper' : 'border-line'} ${j === i ? 'ring-2 ring-olive ring-offset-1 ring-offset-paper' : ''}`}>
                  {j + 1}{rr?.review && <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-brass" />}
                </button></li>
              );
            })}
          </ol>
          <p className="mt-3 text-xs text-muted">Filled: answered. Dot: marked for review. Answers save automatically; the test submits itself when time runs out.</p>
        </aside>
      </div>
    </div>
  );
}

export function MockResult() {
  const { id } = useParams();
  const { data, error } = useApi<AttemptDetail>(`/mock-attempts/${id}`);
  const [filter, setFilter] = useState<'all' | 'wrong' | 'right' | 'skipped'>('wrong');
  if (error) return <p role="alert" className="text-wrong">{error}</p>;
  if (!data) return <p className="text-muted" role="status">Loading result…</p>;
  const m = data.mockTest, qs = m.questions;
  const scored = qs.filter(q => q.correctOption && !q.isDropped);
  const status = (q: MockQ) => { const s = data.responses[q.id]?.selected; return !s ? 'skipped' : s === q.correctOption ? 'right' : 'wrong'; };
  const shown = qs.filter(q => filter === 'all' || status(q) === filter);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="h1">{m.title}: result</h1>
      <section className="panel grid grid-cols-2 sm:grid-cols-4">
        {([['Score', `${data.score} / ${scored.length * m.marksPerQuestion}`], ['Correct', data.correct, 'text-correct'], ['Incorrect', data.incorrect, 'text-wrong'], ['Unanswered', data.unanswered]] as const).map(([l, v, c]) => (
          <div key={l} className="px-4 py-3"><p className={`text-2xl font-semibold tabular-nums ${c ?? ''}`}>{v}</p><p className="text-sm text-muted">{l}</p></div>
        ))}
      </section>
      <p className="text-sm text-muted">{m.marksPerQuestion} marks per correct answer, −{+(m.marksPerQuestion * m.negativeMarkFraction).toFixed(2)} per wrong answer, 0 for unanswered.</p>
      <div className="flex gap-2" role="tablist">
        {(['wrong', 'right', 'skipped', 'all'] as const).map(f => <button key={f} role="tab" aria-selected={filter === f} className={`btn ${filter === f ? 'btn-primary' : ''}`} onClick={() => setFilter(f)}>{{ wrong: 'Incorrect', right: 'Correct', skipped: 'Unanswered', all: 'All' }[f]} ({qs.filter(q => f === 'all' || status(q) === f).length})</button>)}
      </div>
      <ol className="space-y-4">
        {shown.map(q => {
          const sel = data.responses[q.id]?.selected;
          return (
            <li key={q.id} className="panel p-5">
              <p className="mb-2 text-sm font-semibold">Q{q.position} <span className="font-normal text-muted">({paperName(q.exam, q.year)}, Q{q.number}; {q.tags[0]?.subject} › {q.tags[0]?.chapter})</span></p>
              <QuestionText text={q.text} />
              <ul className="mt-3 space-y-1.5">
                {(['A', 'B', 'C', 'D'] as Letter[]).map(l => (
                  <li key={l} className={`flex gap-2 rounded px-2 py-1 font-serif ${q.correctOption === l ? 'bg-correct-soft' : sel === l ? 'bg-wrong-soft' : ''}`}>
                    <span className="font-sans font-semibold">{l}.</span>{q.options[l]}
                  </li>
                ))}
              </ul>
              {q.explanation ? <details className="mt-3 text-sm"><summary className="cursor-pointer font-medium">Explanation</summary><p className="mt-1 whitespace-pre-line font-serif">{q.explanation}</p></details> : <p className="mt-3 text-sm text-muted">Explanation pending.</p>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
