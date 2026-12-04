import { useEffect, useRef, useState } from 'react';
import { api, paperName, STATUS_LABEL, type Letter, type Question, type QState, type Reveal } from '../api';

const LETTERS: Letter[] = ['A', 'B', 'C', 'D'];

export function StatusBadge({ status }: { status: Question['verificationStatus'] }) {
  const tone = {
    OFFICIALLY_VERIFIED: 'bg-correct-soft text-correct', INDEPENDENTLY_VERIFIED: 'bg-olive-soft text-olive',
    NEEDS_REVIEW: 'bg-brass-soft text-brass', DISPUTED: 'bg-wrong-soft text-wrong',
  }[status];
  return <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${tone}`}>{STATUS_LABEL[status]}</span>;
}

/** Keeps the statement layout of UPSC questions (numbered statements, "Select the correct answer…") intact. */
export function QuestionText({ text }: { text: string }) {
  return <div className="font-serif text-[1.075rem] leading-[1.7] whitespace-pre-line">{text}</div>;
}

type Props = { q: Question; index?: number; total?: number; mode?: string; onPrev?: () => void; onNext?: () => void; onChange?: (s: QState) => void };

export default function QuestionCard({ q, index, total, mode, onPrev, onNext, onChange }: Props) {
  const [state, setState] = useState<QState | null>(q.state);
  const [selected, setSelected] = useState<Letter | null>(q.state?.draftSelected ?? null);
  const [reveal, setReveal] = useState<(Reveal & { isCorrect: boolean | null; selected: Letter | null }) | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [msg, setMsg] = useState<string>();
  const [busy, setBusy] = useState(false);
  const started = useRef(Date.now());

  useEffect(() => { started.current = Date.now(); }, [q.id]);

  const patch = async (body: Partial<QState>) => {
    const next = { ...(state ?? { attemptsCount: 0, lastSelected: null, lastIsCorrect: null, lastAttemptAt: null, bookmarked: false, markedForRevision: false, markedForReview: false, draftSelected: null }), ...body };
    setState(next); onChange?.(next);
    try { await api.put(`/questions/${q.id}/state`, body); } catch (e) { setMsg((e as Error).message); }
  };

  const choose = (l: Letter) => {
    if (reveal) return;
    setSelected(l);
    void patch({ draftSelected: l }); // remembered so you can come back later without revealing
  };

  const doReveal = async () => {
    setBusy(true);
    try {
      const r = await api.post<Reveal & { isCorrect: boolean | null; selected: Letter | null }>(`/questions/${q.id}/reveal`, {
        selected, timeSpentSec: Math.round((Date.now() - started.current) / 1000), mode,
      });
      setReveal(r);
      if (selected) {
        const next = { ...(state as QState), attemptsCount: (state?.attemptsCount ?? 0) + 1, lastSelected: selected, lastIsCorrect: r.isCorrect, lastAttemptAt: new Date().toISOString(), draftSelected: null };
        setState(next); onChange?.(next);
      }
    } catch (e) { setMsg((e as Error).message); } finally { setBusy(false); }
  };

  const retry = () => { setReveal(null); setSelected(null); setShowExplanation(false); started.current = Date.now(); };

  const optionTone = (l: Letter) => {
    if (!reveal) return selected === l ? 'border-olive bg-olive-soft' : 'border-line hover:border-ink/30';
    if (reveal.correctOption === l) return 'border-correct bg-correct-soft';
    if (reveal.selected === l) return 'border-wrong bg-wrong-soft';
    return 'border-line opacity-70';
  };
  const bubbleTone = (l: Letter) => {
    if (reveal?.correctOption === l) return 'border-correct bg-correct text-surface';
    if (reveal?.selected === l) return 'border-wrong bg-wrong text-surface';
    if (!reveal && selected === l) return 'border-ink bg-ink text-paper';
    return '';
  };
  const primary = q.tags.find(t => t.primary) ?? q.tags[0];

  return (
    <article className="panel p-5 sm:p-7" aria-labelledby={`q-${q.id}`}>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3 text-sm">
        <div>
          <p id={`q-${q.id}`} className="font-semibold">
            {paperName(q.exam, q.year)}, Question {q.number}{index !== undefined && total ? <span className="font-normal text-muted"> ({index + 1} of {total})</span> : null}
          </p>
          {primary && <p className="text-muted">{primary.subject} › {primary.chapter} › {primary.topic}</p>}
          {q.tags.length > 1 && <p className="text-xs text-muted">Also: {q.tags.filter(t => t !== primary).map(t => t.topic).join(', ')}</p>}
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={q.verificationStatus} />
          {state?.attemptsCount ? (
            <span className={`text-xs ${state.lastIsCorrect ? 'text-correct' : state.lastIsCorrect === false ? 'text-wrong' : 'text-muted'}`}>
              {state.attemptsCount} attempt{state.attemptsCount > 1 ? 's' : ''}, last {state.lastIsCorrect ? 'correct' : state.lastIsCorrect === false ? 'incorrect' : 'ungraded'}
            </span>
          ) : null}
        </div>
      </header>

      <QuestionText text={q.text} />
      {q.hasFigure && <p className="mt-3 rounded bg-brass-soft px-3 py-2 text-sm text-brass">This question has a figure in the original paper. Open the source paper to see it.</p>}

      <fieldset className="mt-5 min-w-0 space-y-2.5" disabled={!!reveal}>
        <legend className="sr-only">Options</legend>
        {LETTERS.map(l => (
          <label key={l} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${optionTone(l)}`}>
            <input type="radio" name={`q${q.id}`} value={l} checked={selected === l} onChange={() => choose(l)} className="sr-only" />
            <span className={`bubble ${bubbleTone(l)}`} aria-hidden>{l}</span>
            <span className="pt-1 font-serif leading-relaxed">{q.options[l]}</span>
          </label>
        ))}
      </fieldset>

      {reveal && (
        <section className="mt-5 space-y-3 rounded-lg bg-sunken p-4 text-sm" aria-live="polite">
          <p className="text-base font-semibold">
            {reveal.isDropped ? 'UPSC dropped this question in the final answer key.'
              : !reveal.correctOption ? 'The answer has not been verified yet.'
              : reveal.selected == null ? `Answer: ${reveal.correctOption}`
              : reveal.isCorrect ? <span className="text-correct">Correct. Answer: {reveal.correctOption}</span>
              : <span className="text-wrong">Incorrect. You chose {reveal.selected}; the answer is {reveal.correctOption}.</span>}
          </p>
          {reveal.correctOption && (q.verificationStatus === 'NEEDS_REVIEW' || q.verificationStatus === 'DISPUTED') && (
            <p className="rounded bg-brass-soft px-3 py-2 text-brass">This is a provisional answer. It has not been matched against an official UPSC key yet, so treat it with care.</p>
          )}
          <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[9rem_1fr]">
            <dt className="text-muted">Verification</dt><dd><StatusBadge status={q.verificationStatus} /></dd>
            <dt className="text-muted">Answer source</dt><dd>{reveal.answerKey ? <a className="underline" href={reveal.answerKey.url} target="_blank" rel="noreferrer">{reveal.answerKey.title}</a> : reveal.answerSource ?? 'Not recorded'}</dd>
            <dt className="text-muted">Question source</dt><dd>{q.source.url ? <a className="underline" href={q.source.url} target="_blank" rel="noreferrer">{q.source.paper}</a> : '—'}{q.source.series ? `, Series ${q.source.series}` : ''}, Q{q.number}</dd>
          </dl>
          {q.extractionNotes && <p className="text-brass">Extraction note: {q.extractionNotes}</p>}
          {showExplanation && (
            <div className="border-t border-line pt-3">
              <p className="mb-1 font-semibold">Explanation</p>
              {reveal.explanation ? <p className="whitespace-pre-line font-serif leading-relaxed">{reveal.explanation}</p> : <p className="text-muted">Explanation pending.</p>}
            </div>
          )}
        </section>
      )}

      {msg && <p role="alert" className="mt-3 text-sm text-wrong">{msg}</p>}

      <div className="mt-5 flex flex-wrap gap-2">
        {!reveal ? <button className="btn btn-primary" onClick={doReveal} disabled={busy}>Show answer</button>
          : <>
              <button className="btn" onClick={() => setShowExplanation(s => !s)} aria-expanded={showExplanation}>{showExplanation ? 'Hide explanation' : 'Show explanation'}</button>
              <button className="btn" onClick={retry}>Try again</button>
            </>}
        <button className={`btn ${state?.markedForReview ? 'border-brass text-brass' : ''}`} aria-pressed={!!state?.markedForReview} onClick={() => patch({ markedForReview: !state?.markedForReview })}>
          {state?.markedForReview ? 'Marked for review' : 'Mark for review'}
        </button>
        <button className={`btn ${state?.bookmarked ? 'border-brass text-brass' : ''}`} aria-pressed={!!state?.bookmarked} onClick={() => patch({ bookmarked: !state?.bookmarked })}>
          {state?.bookmarked ? 'Bookmarked' : 'Bookmark'}
        </button>
        <button className={`btn ${state?.markedForRevision ? 'border-brass text-brass' : ''}`} aria-pressed={!!state?.markedForRevision} onClick={() => patch({ markedForRevision: !state?.markedForRevision })}>
          {state?.markedForRevision ? 'In revision list' : 'Add to revision'}
        </button>
        <button className="btn" onClick={() => setReporting(r => !r)}>Report an error</button>
      </div>
      {(onPrev || onNext) && (
        <div className="mt-4 flex justify-between border-t border-line pt-4">
          {onPrev && <button className="btn" onClick={onPrev} disabled={index === 0}>Previous question</button>}
          {onNext && <button className="btn" onClick={onNext} disabled={index !== undefined && total !== undefined && index >= total - 1}>Next question</button>}
        </div>
      )}

      {reporting && <ReportForm id={q.id} onDone={m => { setReporting(false); setMsg(m); }} />}
    </article>
  );
}

function ReportForm({ id, onDone }: { id: number; onDone: (m: string) => void }) {
  const [text, setText] = useState('');
  const [err, setErr] = useState<string>();
  return (
    <form className="mt-3 space-y-2" onSubmit={async e => {
      e.preventDefault();
      try { await api.post(`/questions/${id}/report`, { message: text }); onDone('Report saved. It appears in the admin review queue.'); } catch (x) { setErr((x as Error).message); }
    }}>
      <label className="block text-sm font-medium" htmlFor={`rep-${id}`}>What is wrong with this question?</label>
      <textarea id={`rep-${id}`} className="field" rows={3} value={text} onChange={e => setText(e.target.value)} placeholder="For example: option C differs from the original paper" required minLength={3} />
      {err && <p className="text-sm text-wrong">{err}</p>}
      <button className="btn btn-primary" type="submit">Send report</button>
    </form>
  );
}
