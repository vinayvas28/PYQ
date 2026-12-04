import { useEffect, useState } from 'react';
import { api, EXAMS, paperName, STATUS_LABEL, type Letter, type Subject, type Verification } from '../api';
import { useApi } from '../hooks';
import { StatusBadge } from '../components/QuestionCard';

type QueueItem = { id: number; exam: string; year: number; originalQuestionNumber: number; questionText: string; verificationStatus: Verification; explanation: string | null; extractionNotes: string | null; reports: { id: number; message: string }[] };
type Full = { id: number; exam: string; year: number; originalQuestionNumber: number; questionText: string; optionA: string; optionB: string; optionC: string; optionD: string; correctOption: Letter | null; isDropped: boolean; explanation: string | null; answerSource: string | null; verificationStatus: Verification; extractionNotes: string | null; hasFigure: boolean; topics: { topicId: number }[]; verifications: { id: number; createdAt: string; answer: string | null; status: Verification; method: string; notes: string | null }[]; reports: { id: number; message: string; resolved: boolean }[] };

const TABS = ['Review queue', 'Add question', 'Import', 'Export', 'Duplicates'] as const;

export default function Admin() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Review queue');
  const [editing, setEditing] = useState<number | null>(null);
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="h1">Question admin</h1>
      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map(t => <button key={t} role="tab" aria-selected={tab === t && !editing} className={`btn ${tab === t && !editing ? 'btn-primary' : ''}`} onClick={() => { setTab(t); setEditing(null); }}>{t}</button>)}
        <form className="ml-auto flex gap-2" onSubmit={e => { e.preventDefault(); const v = Number(new FormData(e.currentTarget).get('id')); if (v) setEditing(v); }}>
          <input name="id" className="field w-32" placeholder="Question ID" inputMode="numeric" aria-label="Question ID to edit" />
          <button className="btn">Edit</button>
        </form>
      </div>
      {editing ? <Editor id={editing} onDone={() => setEditing(null)} />
        : tab === 'Review queue' ? <Queue onEdit={setEditing} />
        : tab === 'Add question' ? <Editor id={null} onDone={() => setTab('Review queue')} />
        : tab === 'Import' ? <Importer />
        : tab === 'Export' ? <Exporter />
        : <Duplicates onEdit={setEditing} />}
    </div>
  );
}

function Queue({ onEdit }: { onEdit: (id: number) => void }) {
  const { data, error } = useApi<QueueItem[]>('/admin/review-queue');
  if (error) return <p role="alert" className="text-wrong">{error}</p>;
  if (!data) return <p className="text-muted">Loading…</p>;
  if (!data.length) return <p className="text-muted">Nothing awaiting review.</p>;
  return (
    <ul className="panel divide-y divide-line">
      {data.map(q => (
        <li key={q.id} className="flex flex-wrap items-start gap-3 p-3 text-sm">
          <span className="w-24 shrink-0 font-medium">{paperName(q.exam, q.year)} Q{q.originalQuestionNumber}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate">{q.questionText}</p>
            <p className="mt-1 flex flex-wrap gap-2 text-xs text-muted">
              <StatusBadge status={q.verificationStatus} />
              {!q.explanation && <span>Explanation pending</span>}
              {q.extractionNotes && <span className="text-brass">Note: {q.extractionNotes}</span>}
              {q.reports.map(r => <span key={r.id} className="text-wrong">Report: {r.message}</span>)}
            </p>
          </div>
          <button className="btn" onClick={() => onEdit(q.id)}>Edit</button>
        </li>
      ))}
    </ul>
  );
}

function Editor({ id, onDone }: { id: number | null; onDone: () => void }) {
  const { data: tax } = useApi<Subject[]>('/taxonomy');
  const { data: q, error } = useApi<Full>(id ? `/admin/questions/${id}` : null);
  const [f, setF] = useState({ exam: 'CAPF', year: '', number: '', questionText: '', optionA: '', optionB: '', optionC: '', optionD: '', correctOption: '' as Letter | '', isDropped: false, explanation: '', answerSource: '', verificationStatus: 'NEEDS_REVIEW' as Verification, extractionNotes: '', hasFigure: false, topicIds: [] as number[] });
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();
  useEffect(() => {
    if (q) setF({ exam: q.exam, year: String(q.year), number: String(q.originalQuestionNumber), questionText: q.questionText, optionA: q.optionA, optionB: q.optionB, optionC: q.optionC, optionD: q.optionD, correctOption: q.correctOption ?? '', isDropped: q.isDropped, explanation: q.explanation ?? '', answerSource: q.answerSource ?? '', verificationStatus: q.verificationStatus, extractionNotes: q.extractionNotes ?? '', hasFigure: q.hasFigure, topicIds: q.topics.map(t => t.topicId) });
  }, [q]);
  if (error) return <p role="alert" className="text-wrong">{error}</p>;
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF(s => ({ ...s, [k]: v }));
  const allTopics = tax?.flatMap(s => s.chapters.flatMap(c => c.topics.map(t => ({ id: t.id, label: `${s.name} › ${c.name} › ${t.name}` })))) ?? [];

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(undefined);
    const body = { ...f, correctOption: f.correctOption || null, explanation: f.explanation || null, answerSource: f.answerSource || null, extractionNotes: f.extractionNotes || null };
    try {
      if (id) await api.put(`/admin/questions/${id}`, body);
      else await api.post('/admin/questions', { ...body, exam: f.exam, year: Number(f.year), number: Number(f.number) });
      setMsg({ ok: true, text: 'Saved.' });
    } catch (x) { setMsg({ ok: false, text: (x as Error).message }); }
  };
  const remove = async () => {
    if (!id || !confirm('Delete this question permanently? Its attempt history is deleted too.')) return;
    await api.del(`/admin/questions/${id}`); onDone();
  };
  const T = ({ k, label, rows = 2 }: { k: 'questionText' | 'optionA' | 'optionB' | 'optionC' | 'optionD' | 'explanation' | 'answerSource' | 'extractionNotes'; label: string; rows?: number }) => (
    <label className="block text-sm"><span className="font-medium">{label}</span><textarea className="field mt-1 font-serif" rows={rows} value={f[k]} onChange={e => set(k, e.target.value)} /></label>
  );

  return (
    <form className="panel space-y-3 p-5" onSubmit={save}>
      <h2 className="h2">{id ? `Edit question ${id}` : 'Add a question'}</h2>
      {!id && <p className="text-sm text-muted">Only add questions transcribed from an original paper. The year's paper must already be imported (it carries the source documents).</p>}
      <div className="grid grid-cols-3 gap-3 sm:w-[30rem]">
        <label className="text-sm"><span className="font-medium">Exam</span><select className="field mt-1" value={f.exam} disabled={!!id} onChange={e => set('exam', e.target.value)}>{EXAMS.map(x => <option key={x}>{x}</option>)}</select></label>
        <label className="text-sm"><span className="font-medium">Year</span><input className="field mt-1" value={f.year} disabled={!!id} onChange={e => set('year', e.target.value)} required /></label>
        <label className="text-sm"><span className="font-medium">Original Q no.</span><input className="field mt-1" value={f.number} disabled={!!id} onChange={e => set('number', e.target.value)} required /></label>
      </div>
      {T({ k: 'questionText', label: 'Question (original wording)', rows: 6 })}
      <div className="grid gap-3 sm:grid-cols-2">{T({ k: 'optionA', label: 'Option A' })}{T({ k: 'optionB', label: 'Option B' })}{T({ k: 'optionC', label: 'Option C' })}{T({ k: 'optionD', label: 'Option D' })}</div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm"><span className="font-medium">Correct option</span>
          <select className="field mt-1" value={f.correctOption} onChange={e => set('correctOption', e.target.value as Letter | '')}><option value="">Unknown</option>{['A', 'B', 'C', 'D'].map(l => <option key={l}>{l}</option>)}</select></label>
        <label className="text-sm"><span className="font-medium">Verification status</span>
          <select className="field mt-1" value={f.verificationStatus} onChange={e => set('verificationStatus', e.target.value as Verification)}>{Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <div className="flex flex-col justify-end gap-1 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.isDropped} onChange={e => set('isDropped', e.target.checked)} /> Dropped by UPSC</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.hasFigure} onChange={e => set('hasFigure', e.target.checked)} /> Has a figure</label>
        </div>
      </div>
      {T({ k: 'answerSource', label: 'Answer source (required for independently verified)' })}
      {T({ k: 'explanation', label: 'Explanation', rows: 4 })}
      {T({ k: 'extractionNotes', label: 'Extraction notes' })}
      <fieldset className="text-sm">
        <legend className="font-medium">Topics (the first is the primary classification)</legend>
        <ul className="mt-1 space-y-1">{f.topicIds.map((t, i) => (
          <li key={t} className="flex items-center gap-2"><span className="flex-1">{i === 0 && <b>Primary: </b>}{allTopics.find(x => x.id === t)?.label ?? t}</span>
            <button type="button" className="btn" onClick={() => set('topicIds', f.topicIds.filter(x => x !== t))}>Remove</button></li>
        ))}</ul>
        <select className="field mt-2" value="" onChange={e => e.target.value && set('topicIds', [...f.topicIds, Number(e.target.value)])} aria-label="Add topic">
          <option value="">Add a topic…</option>{allTopics.filter(t => !f.topicIds.includes(t.id)).map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </fieldset>
      {msg && <p role="alert" className={`whitespace-pre-line text-sm ${msg.ok ? 'text-correct' : 'text-wrong'}`}>{msg.text}</p>}
      <div className="flex gap-2"><button className="btn btn-primary" type="submit">Save question</button><button type="button" className="btn" onClick={onDone}>Close</button>{id && <button type="button" className="btn ml-auto text-wrong" onClick={remove}>Delete question</button>}</div>
      {q && (
        <section className="border-t border-line pt-3 text-sm">
          <h3 className="font-medium">Answer history</h3>
          <ul className="mt-1 space-y-1 text-muted">{q.verifications.map(v => <li key={v.id}>{new Date(v.createdAt).toLocaleString()}: {v.answer ?? '—'}, {STATUS_LABEL[v.status]} ({v.method}{v.notes ? `; ${v.notes}` : ''})</li>)}</ul>
          {q.reports.length > 0 && <><h3 className="mt-3 font-medium">Error reports</h3>
            <ul className="mt-1 space-y-1">{q.reports.map(r => <li key={r.id} className="flex gap-2"><span className={r.resolved ? 'text-muted line-through' : ''}>{r.message}</span>
              <button type="button" className="btn" onClick={async () => { await api.put(`/admin/reports/${r.id}`, { resolved: !r.resolved }); location.reload(); }}>{r.resolved ? 'Reopen' : 'Mark resolved'}</button></li>)}</ul></>}
        </section>
      )}
    </form>
  );
}

function Importer() {
  const [result, setResult] = useState<{ ok: boolean; text: string }>();
  const [year, setYear] = useState('');
  const [exam, setExam] = useState('CAPF');
  const run = async (fn: () => Promise<{ imported: number }>) => {
    setResult(undefined);
    try { const r = await fn(); setResult({ ok: true, text: `Imported ${r.imported} questions.` }); }
    catch (e) { setResult({ ok: false, text: (e as Error).message }); }
  };
  return (
    <div className="space-y-4">
      <section className="panel p-5">
        <h2 className="h2">Import a paper (JSON)</h2>
        <p className="mt-1 text-sm text-muted">One file per paper (sitting) in the format described in DATA_IMPORT_GUIDE.md. The whole file is rejected if any question fails validation.</p>
        <input className="mt-3 text-sm" type="file" accept=".json,application/json" aria-label="Paper JSON file" onChange={e => { const file = e.target.files?.[0]; if (file) run(async () => api.post('/admin/import/json', JSON.parse(await file.text()))); }} />
      </section>
      <section className="panel p-5">
        <h2 className="h2">Import questions (CSV)</h2>
        <p className="mt-1 text-sm text-muted">Adds or updates questions in a year whose paper JSON is already imported. Columns: number, question, option_a…option_d, answer, dropped, status, answer_source, explanation, topics (slugs separated by ;), notes, has_figure.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select className="field w-28" value={exam} onChange={e => setExam(e.target.value)} aria-label="Exam">{EXAMS.map(x => <option key={x}>{x}</option>)}</select>
          <input className="field w-28" placeholder="Year" value={year} onChange={e => setYear(e.target.value)} aria-label="Year" />
          <input className="text-sm" type="file" accept=".csv,text/csv" aria-label="CSV file" disabled={!year} onChange={e => { const file = e.target.files?.[0]; if (file) run(async () => api.post('/admin/import/csv', { exam, year: Number(year), csv: await file.text() })); }} />
        </div>
      </section>
      {result && <pre role="alert" className={`panel whitespace-pre-wrap p-4 text-sm ${result.ok ? 'text-correct' : 'text-wrong'}`}>{result.text}</pre>}
    </div>
  );
}

function Exporter() {
  return (
    <section className="panel space-y-2 p-5">
      <h2 className="h2">Export the question bank</h2>
      <p className="text-sm text-muted">JSON keeps sources and paper metadata and can be re-imported as is. CSV is for spreadsheets.</p>
      <div className="flex gap-2"><a className="btn" href="/api/admin/export?format=json">Download JSON</a><a className="btn" href="/api/admin/export?format=csv">Download CSV</a></div>
    </section>
  );
}

function Duplicates({ onEdit }: { onEdit: (id: number) => void }) {
  const { data } = useApi<{ id: number; exam: string; year: number; originalQuestionNumber: number; questionText: string }[][]>('/admin/duplicates');
  if (!data) return <p className="text-muted">Checking…</p>;
  if (!data.length) return <p className="text-muted">No duplicate question texts found.</p>;
  return (
    <ul className="space-y-3">{data.map((g, i) => (
      <li key={i} className="panel p-4 text-sm"><p className="mb-2 font-serif">{g[0].questionText}</p>
        <div className="flex flex-wrap gap-2">{g.map(q => <button key={q.id} className="btn" onClick={() => onEdit(q.id)}>{paperName(q.exam, q.year)} Q{q.originalQuestionNumber}</button>)}</div></li>
    ))}</ul>
  );
}
