import { Link } from 'react-router';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import { useApi } from '../hooks';
import { paperName } from '../api';

export type Row = { id: number; name: string; parent?: string; total: number; attempted: number; correct: number; incorrect: number; accuracy: number };
export type Stats = {
  totalQuestions: number; attempted: number; unattempted: number; correct: number; incorrect: number; accuracy: number; historicalAccuracy: number;
  subjects: Row[]; chapters: Row[]; topics: Row[]; weakestSubjects: Row[]; weakestChapters: Row[]; mostIncorrectTopics: Row[];
  daily: { date: string; attempted: number; correct: number; accuracy: number }[]; yearDistribution: { year: number; count: number }[];
  revision: { marked: number; nowCorrect: number };
};
type Hist = { id: number; createdAt: string; selectedOption: string | null; isCorrect: boolean | null; mode: string | null; question: { exam?: string; year: number; originalQuestionNumber: number; questionText: string } };

const axis = { stroke: 'var(--muted)', fontSize: 12 };
const tip = { contentStyle: { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 6, color: 'var(--ink)' } };

export function ChartPanel({ title, children, empty, height }: { title: string; children: React.ReactElement; empty?: boolean; height?: number }) {
  return (
    <section className="panel p-4">
      <h2 className="h2 mb-3">{title}</h2>
      {empty ? <p className="grid h-56 place-items-center text-sm text-muted">No data yet.</p> : <div className="h-56" style={height ? { height } : undefined}><ResponsiveContainer>{children}</ResponsiveContainer></div>}
    </section>
  );
}

export default function Dashboard() {
  const { data: s, error, loading } = useApi<Stats>('/stats');
  const { data: hist } = useApi<Hist[]>('/history?limit=8');
  if (loading) return <p className="text-muted" role="status">Loading dashboard…</p>;
  if (error || !s) return <p role="alert" className="text-wrong">Could not load the dashboard: {error}. Check that the API server is running.</p>;

  const subjects = s.subjects.filter(x => x.total > 0);
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="h1">Dashboard</h1>

      {s.totalQuestions === 0 && (
        <div className="panel border-brass bg-brass-soft p-5">
          <p className="font-semibold">The question bank is empty.</p>
          <p className="mt-1 text-sm">Questions are added only after they are extracted from the original UPSC papers and checked. Track progress in <Link className="underline" to="/coverage">research coverage</Link>.</p>
        </div>
      )}

      <section aria-label="Totals" className="panel grid grid-cols-2 divide-line sm:grid-cols-3 lg:grid-cols-6 lg:divide-x">
        {([['PYQs in bank', s.totalQuestions], ['Attempted', s.attempted], ['Unattempted', s.unattempted], ['Correct', s.correct, 'text-correct'], ['Incorrect', s.incorrect, 'text-wrong'], ['Accuracy', `${s.accuracy}%`]] as const).map(([l, v, c]) => (
          <div key={l} className="px-4 py-3">
            <p className={`text-2xl font-semibold tabular-nums ${c ?? ''}`}>{v}</p>
            <p className="text-sm text-muted">{l}</p>
          </div>
        ))}
      </section>
      <p className="-mt-3 text-xs text-muted">Accuracy uses your latest answer to each question. Across every attempt you have ever made it is {s.historicalAccuracy}%.</p>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* one row per subject: interval={0} stops Recharts from skipping labels, which misaligned names with bars */}
        <ChartPanel title="Subject-wise performance" empty={!subjects.some(x => x.attempted)} height={Math.max(224, subjects.length * 30 + 60)}>
          <BarChart data={subjects} layout="vertical" margin={{ left: 8, right: 8 }}>
            <CartesianGrid horizontal={false} stroke="var(--line)" />
            <XAxis type="number" {...axis} allowDecimals={false} /><YAxis type="category" dataKey="name" {...axis} width={170} interval={0} />
            <Tooltip {...tip} /><Legend />
            <Bar isAnimationActive={false} dataKey="correct" name="Correct" stackId="a" fill="var(--correct)" />
            <Bar isAnimationActive={false} dataKey="incorrect" name="Incorrect" stackId="a" fill="var(--wrong)" />
          </BarChart>
        </ChartPanel>
        <ChartPanel title="Accuracy over time" empty={!s.daily.length}>
          <LineChart data={s.daily}><CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis dataKey="date" {...axis} /><YAxis domain={[0, 100]} unit="%" {...axis} />
            <Tooltip {...tip} /><Line isAnimationActive={false} dataKey="accuracy" name="Accuracy" stroke="var(--olive)" strokeWidth={2} dot={false} />
          </LineChart>
        </ChartPanel>
        <ChartPanel title="Questions attempted per day" empty={!s.daily.length}>
          <BarChart data={s.daily}><CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis dataKey="date" {...axis} /><YAxis allowDecimals={false} {...axis} />
            <Tooltip {...tip} /><Bar isAnimationActive={false} dataKey="attempted" name="Attempted" fill="var(--olive)" />
          </BarChart>
        </ChartPanel>
        <ChartPanel title="Questions in the bank by year" empty={!s.yearDistribution.length}>
          <BarChart data={s.yearDistribution}><CartesianGrid stroke="var(--line)" vertical={false} />
            <XAxis dataKey="year" {...axis} /><YAxis allowDecimals={false} {...axis} />
            <Tooltip {...tip} /><Bar isAnimationActive={false} dataKey="count" name="Questions" fill="var(--ink)" />
          </BarChart>
        </ChartPanel>
      </div>

      <section className="panel p-4" aria-label="Correct versus incorrect">
        <h2 className="h2">Correct versus incorrect</h2>
        {s.correct + s.incorrect === 0 ? <p className="mt-2 text-sm text-muted">Answer a few questions to see the split.</p> : (
          <>
            <div className="mt-3 flex h-4 overflow-hidden rounded-full bg-sunken" role="img" aria-label={`${s.correct} correct, ${s.incorrect} incorrect`}>
              <div className="bg-correct" style={{ width: `${(s.correct / (s.correct + s.incorrect)) * 100}%` }} />
              <div className="bg-wrong flex-1" />
            </div>
            <p className="mt-2 text-sm"><span className="text-correct">{s.correct} correct</span>, <span className="text-wrong">{s.incorrect} incorrect</span></p>
          </>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <WeakList title="Weakest subjects" rows={s.weakestSubjects} link={r => `/practice?subjectId=${r.id}&title=${encodeURIComponent(r.name)}`} />
        <WeakList title="Weakest chapters" rows={s.weakestChapters} link={r => `/practice?chapterId=${r.id}&title=${encodeURIComponent(r.name)}`} />
        <WeakList title="Topics you get wrong most" rows={s.mostIncorrectTopics} metric={r => `${r.incorrect} wrong`} link={r => `/practice?topicId=${r.id}&progress=incorrect&title=${encodeURIComponent(r.name)}`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <section className="panel p-4">
          <h2 className="h2 mb-2">Recent practice</h2>
          {!hist?.length ? <p className="text-sm text-muted">Nothing yet.</p> : (
            <ul className="divide-y divide-line text-sm">
              {hist.map(h => (
                <li key={h.id} className="flex gap-3 py-2">
                  <span className={`w-16 shrink-0 font-medium ${h.isCorrect ? 'text-correct' : h.isCorrect === false ? 'text-wrong' : 'text-muted'}`}>{h.isCorrect ? 'Correct' : h.isCorrect === false ? 'Wrong' : 'Viewed'}</span>
                  <span className="min-w-0 flex-1 truncate">{paperName(h.question.exam, h.question.year)} Q{h.question.originalQuestionNumber}: {h.question.questionText}</span>
                  <time className="shrink-0 text-muted" dateTime={h.createdAt}>{new Date(h.createdAt).toLocaleDateString()}</time>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section id="revision" className="panel p-4">
          <h2 className="h2">Revision progress</h2>
          <p className="mt-2 text-3xl font-semibold tabular-nums">{s.revision.nowCorrect}<span className="text-lg text-muted"> / {s.revision.marked}</span></p>
          <p className="text-sm text-muted">bookmarked or revision questions you now answer correctly</p>
          <Link className="btn mt-3" to="/practice?progress=revision&title=Revision">Practise revision list</Link>
        </section>
      </div>
    </div>
  );
}

function WeakList({ title, rows, link, metric = r => `${r.accuracy}%` }: { title: string; rows: Row[]; link: (r: Row) => string; metric?: (r: Row) => string }) {
  return (
    <section className="panel p-4">
      <h2 className="h2 mb-2">{title}</h2>
      {!rows.length ? <p className="text-sm text-muted">Needs at least 3 answered questions per area.</p> : (
        <ul className="space-y-1.5 text-sm">
          {rows.map(r => (
            <li key={r.id} className="flex justify-between gap-2">
              <Link className="truncate underline-offset-2 hover:underline" to={link(r)} title={r.parent}>{r.name}</Link>
              <span className="shrink-0 tabular-nums text-wrong">{metric(r)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
