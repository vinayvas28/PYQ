import { useApi } from '../hooks';
import { paperName } from '../api';

type Row = { id: number; exam: string; year: number; paper: string; totalInSource: number; extracted: number; verified: number; official: number; independent: number; awaitingVerification: number; disputed: number; classified: number; withExtractionNotes: number; explained: number; reconciled: boolean; questionPaper?: string; answerKey: string | null };

export default function Coverage() {
  const { data, error } = useApi<Row[]>('/coverage');
  if (error) return <p role="alert" className="text-wrong">{error}</p>;
  if (!data) return <p className="text-muted" role="status">Loading…</p>;
  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="h1">Research coverage</h1>
      <p className="mt-1 max-w-3xl text-sm text-muted">How much of each original paper (CAPF Paper I, CDS General Knowledge, CSE Prelims GS Paper I) is in the bank. A paper counts as complete only when the extracted count matches the source paper. Full source notes are in RESEARCH_SOURCES.md.</p>
      <div className="panel mt-6 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-line text-left text-muted">
            <tr>{['Paper', 'In source paper', 'Extracted', 'Verified answers', 'Awaiting verification', 'Disputed / dropped', 'Classified', 'Explained', 'Extraction notes', 'Status', 'Sources'].map(h => <th key={h} className="p-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line tabular-nums">
            {data.length === 0 && <tr><td colSpan={11} className="p-3 text-muted">No papers imported yet</td></tr>}
            {data.map(r => {
              return (
                <tr key={r.id}>
                  <td className="p-3 font-semibold whitespace-nowrap">{paperName(r.exam, r.year)}</td><td className="p-3">{r.totalInSource}</td><td className="p-3">{r.extracted}</td>
                  <td className="p-3">{r.verified} <span className="text-xs text-muted">({r.official} official)</span></td>
                  <td className="p-3">{r.awaitingVerification}</td><td className="p-3">{r.disputed}</td><td className="p-3">{r.classified}</td><td className="p-3">{r.explained}</td><td className="p-3">{r.withExtractionNotes}</td>
                  <td className="p-3">{r.reconciled ? <span className="text-correct">Complete</span> : <span className="text-brass">{r.totalInSource - r.extracted} missing</span>}</td>
                  <td className="p-3 whitespace-nowrap">{r.questionPaper && <a className="underline" href={r.questionPaper} target="_blank" rel="noreferrer">Paper</a>}{r.answerKey && <> · <a className="underline" href={r.answerKey} target="_blank" rel="noreferrer">Key</a></>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
