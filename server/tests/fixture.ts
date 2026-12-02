// TEST-ONLY synthetic data. Never imported into the real database.
export function fixturePaper(): any {
  const q = (n: number, answer: string | null, status: string, topic: string) => ({
    n, text: `TEST FIXTURE question ${n} (HC≡CH, ₹150, हिंदी)`, options: { A: 'alpha', B: 'beta', C: 'gamma', D: 'delta' },
    answer, dropped: false, answerSource: 'test fixture', status, explanation: `Explanation ${n}`, topics: [topic], notes: null, hasFigure: false,
  });
  return {
    year: 2099, paper: 'I', totalQuestions: 5, maxMarks: 10, durationMinutes: 10, negativeMarkFraction: 1 / 3, series: 'A',
    questionPaper: { title: 'TEST paper', url: 'https://example.test/qp.pdf', isOfficial: false },
    answerKey: { title: 'TEST key', url: 'https://example.test/key.pdf', isOfficial: true },
    questions: [
      q(1, 'A', 'OFFICIALLY_VERIFIED', 'history/ancient/buddhism'),
      q(2, 'B', 'OFFICIALLY_VERIFIED', 'history/ancient/buddhism'),
      q(3, 'C', 'OFFICIALLY_VERIFIED', 'physics/optics/reflection'),
      { ...q(4, null, 'DISPUTED', 'physics/optics/reflection'), dropped: true },
    ],
  };
}
