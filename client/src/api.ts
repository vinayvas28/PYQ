export type Letter = 'A' | 'B' | 'C' | 'D';
export type Verification = 'OFFICIALLY_VERIFIED' | 'INDEPENDENTLY_VERIFIED' | 'NEEDS_REVIEW' | 'DISPUTED';
export type Tag = { primary: boolean; topicId: number; topic: string; chapterId: number; chapter: string; subjectId: number; subject: string };
export type QState = { attemptsCount: number; lastSelected: Letter | null; lastIsCorrect: boolean | null; lastAttemptAt: string | null; bookmarked: boolean; markedForRevision: boolean; markedForReview: boolean; draftSelected: Letter | null };
export type Reveal = { correctOption: Letter | null; isDropped: boolean; explanation: string | null; answerSource: string | null; answerKey: { title: string; url: string; official: boolean } | null };
export type Question = {
  id: number; exam: Exam; year: number; number: number; text: string; options: Record<Letter, string>; hasFigure: boolean; extractionNotes: string | null;
  verificationStatus: Verification; tags: Tag[]; source: { paper?: string; url?: string; series?: string | null }; state: QState | null;
} & Partial<Reveal>;
export type Exam = 'CAPF' | 'CDS-I' | 'CDS-II' | 'CSE';
export const EXAMS: Exam[] = ['CAPF', 'CDS-I', 'CDS-II', 'CSE'];
/** "CAPF 2023", "CDS 2024-I", "CSE 2025". Older rows without an exam are CAPF. */
export const paperName = (exam: string | undefined, year: number) => !exam || exam === 'CAPF' || exam === 'CSE' ? `${exam ?? 'CAPF'} ${year}` : `CDS ${year}-${exam.split('-')[1]}`;
/** Exam filter label */
export const examLabel = (e: Exam) => e === 'CAPF' ? 'CAPF' : e === 'CSE' ? 'CSE Prelims (GS I)' : `CDS ${e.slice(4)} (GK)`;
export type PaperRow = { id: number; exam: Exam; year: number; paper: string; questions: number; totalQuestions: number };
export type Subject = { id: number; slug: string; name: string; count: number; chapters: { id: number; slug: string; name: string; count: number; topics: { id: number; slug: string; name: string; count: number }[] }[] };

async function req<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init, headers: init?.json !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data.errors ?? [data.error ?? `Request failed (${res.status})`]).join('\n'));
  return data as T;
}
export const api = {
  get: <T,>(p: string) => req<T>(p),
  post: <T,>(p: string, json?: unknown) => req<T>(p, { method: 'POST', json: json ?? {} }),
  put: <T,>(p: string, json: unknown) => req<T>(p, { method: 'PUT', json }),
  del: (p: string) => req<void>(p, { method: 'DELETE' }),
};

export const STATUS_LABEL: Record<Verification, string> = {
  OFFICIALLY_VERIFIED: 'Officially verified', INDEPENDENTLY_VERIFIED: 'Independently verified', NEEDS_REVIEW: 'Needs review', DISPUTED: 'Disputed',
};
