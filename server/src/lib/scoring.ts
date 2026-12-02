export type Letter = 'A' | 'B' | 'C' | 'D';
export type ScoreItem = { correct: Letter | null; dropped: boolean; selected?: Letter | null };
export type Scheme = { marksPerQuestion: number; negativeMarkFraction: number };

/** UPSC-style scoring. Dropped questions and questions with no known answer are excluded from scoring. */
export function scoreTest(items: ScoreItem[], s: Scheme) {
  let correct = 0, incorrect = 0, unanswered = 0, excluded = 0;
  for (const it of items) {
    if (it.dropped || !it.correct) { excluded++; continue; }
    if (!it.selected) unanswered++;
    else if (it.selected === it.correct) correct++;
    else incorrect++;
  }
  const score = round2(correct * s.marksPerQuestion - incorrect * s.marksPerQuestion * s.negativeMarkFraction);
  return { correct, incorrect, unanswered, excluded, score, maxScore: (items.length - excluded) * s.marksPerQuestion };
}

export const accuracy = (correct: number, attempted: number) => (attempted ? round2((correct / attempted) * 100) : 0);
const round2 = (n: number) => Math.round(n * 100) / 100;
