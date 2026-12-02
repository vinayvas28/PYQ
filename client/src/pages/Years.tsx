import { Link } from 'react-router';
import { useApi } from '../hooks';

export default function Years() {
  const { data, error } = useApi<{ id: number; year: number; questions: number; totalQuestions: number }[]>('/years');
  if (error) return <p role="alert" className="text-wrong">{error}</p>;
  if (!data) return <p className="text-muted" role="status">Loading…</p>;
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="h1">Year-wise practice</h1>
      {data.length === 0 && <p className="mt-4 text-muted">No papers imported yet. See <Link className="underline" to="/coverage">research coverage</Link>.</p>}
      <ul className="mt-6 divide-y divide-line panel">
        {data.map(y => (
          <li key={y.id} className="flex flex-wrap items-center gap-3 p-4">
            <span className="text-lg font-semibold tabular-nums">{y.year}</span>
            <span className="text-sm text-muted">{y.questions} of {y.totalQuestions} questions available</span>
            <span className="flex-1" />
            <Link className="btn" to={`/practice?year=${y.year}&title=${y.year} Paper I`}>Practise</Link>
            <Link className="btn" to={`/mocks?year=${y.year}`}>Take as mock test</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
