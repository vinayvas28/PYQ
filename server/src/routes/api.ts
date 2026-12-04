import { Router } from 'express';
import { z } from 'zod';
import { prisma, USER_ID } from '../db.js';
import type { Prisma } from '../generated/prisma/client.js';
import { accuracy, scoreTest, type Letter } from '../lib/scoring.js';
import { examSchema } from '../lib/importer.js';

export const api = Router();
const letter = z.enum(['A', 'B', 'C', 'D']);
const int = (v: unknown) => (v === undefined || v === '' ? undefined : Number(v));

const questionInclude = {
  topics: { include: { topic: { include: { chapter: { include: { subject: true } } } } }, orderBy: { isPrimary: 'desc' } },
  examPaper: { include: { questionPaper: true, answerKey: true } },
  states: { where: { userId: USER_ID } },
} satisfies Prisma.QuestionInclude;
type QWithAll = Prisma.QuestionGetPayload<{ include: typeof questionInclude }>;

/** Public shape. The answer, explanation and answer source stay hidden until reveal. */
function toDto(q: QWithAll, reveal = false) {
  const st = q.states[0];
  return {
    id: q.id, exam: q.exam, year: q.year, number: q.originalQuestionNumber, text: q.questionText,
    options: { A: q.optionA, B: q.optionB, C: q.optionC, D: q.optionD },
    hasFigure: q.hasFigure, extractionNotes: q.extractionNotes, verificationStatus: q.verificationStatus,
    tags: q.topics.map(t => ({
      primary: t.isPrimary, topicId: t.topicId, topic: t.topic.name, chapterId: t.topic.chapterId, chapter: t.topic.chapter.name,
      subjectId: t.topic.chapter.subjectId, subject: t.topic.chapter.subject.name,
    })),
    source: { paper: q.examPaper.questionPaper?.title, url: q.examPaper.questionPaper?.url, series: q.examPaper.series },
    state: st ? {
      attemptsCount: st.attemptsCount, lastSelected: st.lastSelected, lastIsCorrect: st.lastIsCorrect, lastAttemptAt: st.lastAttemptAt,
      bookmarked: st.bookmarked, markedForRevision: st.markedForRevision, markedForReview: st.markedForReview, draftSelected: st.draftSelected,
    } : null,
    ...(reveal ? revealDto(q) : {}),
  };
}
const revealDto = (q: QWithAll) => ({
  correctOption: q.correctOption, isDropped: q.isDropped, explanation: q.explanation, answerSource: q.answerSource,
  answerKey: q.examPaper.answerKey ? { title: q.examPaper.answerKey.title, url: q.examPaper.answerKey.url, official: q.examPaper.answerKey.isOfficial } : null,
});

// ---------- taxonomy ----------
api.get('/taxonomy', async (_req, res) => {
  const [subjects, counts] = await Promise.all([
    prisma.subject.findMany({ orderBy: { order: 'asc' }, include: { chapters: { orderBy: { order: 'asc' }, include: { topics: { orderBy: { order: 'asc' } } } } } }),
    prisma.questionTopic.groupBy({ by: ['topicId'], _count: true }),
  ]);
  const byTopic = new Map(counts.map(c => [c.topicId, c._count]));
  res.json(subjects.map(s => {
    const chapters = s.chapters.map(c => {
      const topics = c.topics.map(t => ({ id: t.id, slug: t.slug, name: t.name, count: byTopic.get(t.id) ?? 0 }));
      return { id: c.id, slug: c.slug, name: c.name, count: topics.reduce((a, t) => a + t.count, 0), topics };
    });
    return { id: s.id, slug: s.slug, name: s.name, count: chapters.reduce((a, c) => a + c.count, 0), chapters };
  }));
});

api.get('/years', async (_req, res) => {
  const papers = await prisma.examPaper.findMany({ orderBy: [{ year: 'asc' }, { exam: 'asc' }], include: { _count: { select: { questions: true } } } });
  res.json(papers.map(p => ({ id: p.id, exam: p.exam, year: p.year, paper: p.paper, questions: p._count.questions, totalQuestions: p.totalQuestions })));
});

// ---------- questions ----------
const listQuery = z.object({
  subjectId: z.preprocess(int, z.number().int().optional()),
  chapterId: z.preprocess(int, z.number().int().optional()),
  topicId: z.preprocess(int, z.number().int().optional()),
  exam: examSchema.optional().catch(undefined),
  paperId: z.preprocess(int, z.number().int().optional()),
  year: z.preprocess(int, z.number().int().optional()),
  number: z.preprocess(int, z.number().int().optional()),
  q: z.string().trim().optional(),
  progress: z.enum(['all', 'attempted', 'unattempted', 'correct', 'incorrect', 'bookmarked', 'revision', 'review']).default('all'),
  verification: z.enum(['OFFICIALLY_VERIFIED', 'INDEPENDENTLY_VERIFIED', 'NEEDS_REVIEW', 'DISPUTED']).optional(),
  random: z.preprocess(v => v === 'true' || v === '1', z.boolean()).default(false),
  limit: z.preprocess(int, z.number().int().min(1).max(500).default(50)),
  offset: z.preprocess(int, z.number().int().min(0).default(0)),
});

export function buildWhere(f: z.infer<typeof listQuery>): Prisma.QuestionWhereInput {
  const and: Prisma.QuestionWhereInput[] = [];
  if (f.topicId) and.push({ topics: { some: { topicId: f.topicId } } });
  else if (f.chapterId) and.push({ topics: { some: { topic: { chapterId: f.chapterId } } } });
  else if (f.subjectId) and.push({ topics: { some: { topic: { chapter: { subjectId: f.subjectId } } } } });
  if (f.exam) and.push({ exam: f.exam });
  if (f.paperId) and.push({ examPaperId: f.paperId });
  if (f.year) and.push({ year: f.year });
  if (f.number) and.push({ originalQuestionNumber: f.number });
  if (f.verification) and.push({ verificationStatus: f.verification });
  if (f.q) {
    const c = { contains: f.q, mode: 'insensitive' as const };
    and.push({ OR: [
      { questionText: c }, { optionA: c }, { optionB: c }, { optionC: c }, { optionD: c },
      { topics: { some: { topic: { OR: [{ name: c }, { chapter: { name: c } }, { chapter: { subject: { name: c } } }] } } } },
    ] });
  }
  const st = (w: Prisma.UserQuestionStateWhereInput) => ({ states: { some: { userId: USER_ID, ...w } } });
  switch (f.progress) {
    case 'attempted': and.push(st({ attemptsCount: { gt: 0 } })); break;
    case 'unattempted': and.push({ NOT: st({ attemptsCount: { gt: 0 } }) }); break;
    case 'correct': and.push(st({ lastIsCorrect: true })); break;
    case 'incorrect': and.push(st({ lastIsCorrect: false })); break;
    case 'bookmarked': and.push(st({ bookmarked: true })); break;
    case 'revision': and.push({ OR: [st({ markedForRevision: true }), st({ bookmarked: true })] }); break;
    case 'review': and.push(st({ markedForReview: true })); break;
  }
  return { AND: and };
}

api.get('/questions', async (req, res) => {
  const f = listQuery.parse(req.query);
  const where = buildWhere(f);
  const total = await prisma.question.count({ where });
  let ids: number[] | undefined;
  if (f.random) {
    const all = await prisma.question.findMany({ where, select: { id: true } });
    ids = shuffle(all.map(a => a.id)).slice(0, f.limit);
  }
  const rows = await prisma.question.findMany({
    where: ids ? { id: { in: ids } } : where, include: questionInclude,
    orderBy: [{ year: 'desc' }, { exam: 'asc' }, { originalQuestionNumber: 'asc' }], skip: ids ? 0 : f.offset, take: f.limit,
  });
  if (ids) rows.sort((a, b) => ids!.indexOf(a.id) - ids!.indexOf(b.id));
  res.json({ total, items: rows.map(r => toDto(r)) });
});

api.get('/questions/:id', async (req, res) => {
  const q = await prisma.question.findUnique({ where: { id: Number(req.params.id) }, include: questionInclude });
  if (!q) return void res.status(404).json({ error: 'not found' });
  res.json(toDto(q));
});

/** Reveal = the moment an attempt is recorded. Each reveal appends a new Attempt row (history is never overwritten). */
api.post('/questions/:id/reveal', async (req, res) => {
  const body = z.object({ selected: letter.nullish(), timeSpentSec: z.number().int().min(0).max(36000).nullish(), mode: z.string().max(40).nullish() }).parse(req.body ?? {});
  const id = Number(req.params.id);
  const q = await prisma.question.findUnique({ where: { id }, include: questionInclude });
  if (!q) return void res.status(404).json({ error: 'not found' });
  const selected = body.selected ?? null;
  const isCorrect = selected && q.correctOption && !q.isDropped ? selected === q.correctOption : null;
  await prisma.$transaction([
    prisma.attempt.create({ data: { userId: USER_ID, questionId: id, selectedOption: selected, isCorrect, revealed: true, timeSpentSec: body.timeSpentSec ?? null, mode: body.mode ?? null } }),
    // Revealing without choosing an option is logged in history but does not count as an attempt.
    prisma.userQuestionState.upsert({
      where: { userId_questionId: { userId: USER_ID, questionId: id } },
      create: { userId: USER_ID, questionId: id, attemptsCount: selected ? 1 : 0, correctCount: isCorrect ? 1 : 0, lastSelected: selected, lastIsCorrect: selected ? isCorrect : null, lastAttemptAt: selected ? new Date() : null, draftSelected: null },
      update: selected
        ? { attemptsCount: { increment: 1 }, correctCount: { increment: isCorrect ? 1 : 0 }, lastSelected: selected, lastIsCorrect: isCorrect, lastAttemptAt: new Date(), draftSelected: null }
        : {},
    }),
  ]);
  res.json({ isCorrect, selected, ...revealDto(q) });
});

api.put('/questions/:id/state', async (req, res) => {
  const body = z.object({ bookmarked: z.boolean(), markedForRevision: z.boolean(), markedForReview: z.boolean(), draftSelected: letter.nullable() }).partial().parse(req.body);
  const questionId = Number(req.params.id);
  const st = await prisma.userQuestionState.upsert({
    where: { userId_questionId: { userId: USER_ID, questionId } }, create: { userId: USER_ID, questionId, ...body }, update: body,
  });
  res.json(st);
});

api.get('/questions/:id/attempts', async (req, res) => {
  res.json(await prisma.attempt.findMany({ where: { userId: USER_ID, questionId: Number(req.params.id) }, orderBy: { createdAt: 'desc' } }));
});

api.post('/questions/:id/report', async (req, res) => {
  const { message } = z.object({ message: z.string().trim().min(3).max(2000) }).parse(req.body);
  res.status(201).json(await prisma.errorReport.create({ data: { questionId: Number(req.params.id), message } }));
});

// ---------- analytics ----------
api.get('/stats', async (_req, res) => {
  const [totalQuestions, states, tags, attempts, yearDist] = await Promise.all([
    prisma.question.count(),
    prisma.userQuestionState.findMany({ where: { userId: USER_ID } }),
    prisma.questionTopic.findMany({ include: { topic: { include: { chapter: { include: { subject: true } } } } } }),
    prisma.attempt.findMany({ where: { userId: USER_ID, selectedOption: { not: null } }, orderBy: { createdAt: 'asc' }, select: { createdAt: true, isCorrect: true, questionId: true } }),
    prisma.question.groupBy({ by: ['year'], _count: true, orderBy: { year: 'asc' } }),
  ]);
  const stateBy = new Map(states.map(s => [s.questionId, s]));
  const attempted = states.filter(s => s.attemptsCount > 0);
  const correct = attempted.filter(s => s.lastIsCorrect === true).length;
  const incorrect = attempted.filter(s => s.lastIsCorrect === false).length;

  // Per subject/chapter/topic, latest result per question (each question counted once per bucket).
  type B = { id: number; name: string; parent?: string; total: number; attempted: number; correct: number; incorrect: number; seen: Set<number> };
  const buckets = { subject: new Map<number, B>(), chapter: new Map<number, B>(), topic: new Map<number, B>() };
  const add = (m: Map<number, B>, id: number, name: string, qid: number, parent?: string) => {
    let b = m.get(id); if (!b) m.set(id, b = { id, name, parent, total: 0, attempted: 0, correct: 0, incorrect: 0, seen: new Set() });
    if (b.seen.has(qid)) return; b.seen.add(qid); b.total++;
    const s = stateBy.get(qid); if (!s || s.attemptsCount === 0) return;
    b.attempted++; if (s.lastIsCorrect === true) b.correct++; if (s.lastIsCorrect === false) b.incorrect++;
  };
  for (const t of tags) {
    const ch = t.topic.chapter, su = ch.subject;
    add(buckets.subject, su.id, su.name, t.questionId);
    add(buckets.chapter, ch.id, ch.name, t.questionId, su.name);
    add(buckets.topic, t.topic.id, t.topic.name, t.questionId, `${su.name} › ${ch.name}`);
  }
  const fin = (m: Map<number, B>) => [...m.values()].map(({ seen, ...b }) => ({ ...b, accuracy: accuracy(b.correct, b.correct + b.incorrect) }));
  const weakest = (rows: ReturnType<typeof fin>) => rows.filter(r => r.attempted >= 3).sort((a, b) => a.accuracy - b.accuracy).slice(0, 5);

  const byDay = new Map<string, { date: string; attempted: number; correct: number }>();
  for (const a of attempts) {
    const d = a.createdAt.toISOString().slice(0, 10);
    const r = byDay.get(d) ?? { date: d, attempted: 0, correct: 0 }; r.attempted++; if (a.isCorrect) r.correct++; byDay.set(d, r);
  }
  const subjects = fin(buckets.subject), chapters = fin(buckets.chapter), topics = fin(buckets.topic);
  const revisionMarked = states.filter(s => s.markedForRevision || s.bookmarked);
  res.json({
    totalQuestions, attempted: attempted.length, unattempted: totalQuestions - attempted.length, correct, incorrect,
    accuracy: accuracy(correct, correct + incorrect),
    historicalAccuracy: accuracy(attempts.filter(a => a.isCorrect).length, attempts.filter(a => a.isCorrect !== null).length),
    subjects, chapters, topics,
    weakestSubjects: weakest(subjects), weakestChapters: weakest(chapters),
    mostIncorrectTopics: [...topics].filter(t => t.incorrect > 0).sort((a, b) => b.incorrect - a.incorrect).slice(0, 8),
    daily: [...byDay.values()].map(d => ({ ...d, accuracy: accuracy(d.correct, d.attempted) })),
    yearDistribution: yearDist.map(y => ({ year: y.year, count: y._count })),
    revision: { marked: revisionMarked.length, nowCorrect: revisionMarked.filter(s => s.lastIsCorrect === true).length },
  });
});

api.get('/history', async (req, res) => {
  const take = Math.min(Number(req.query.limit ?? 30), 200);
  const rows = await prisma.attempt.findMany({
    where: { userId: USER_ID }, orderBy: { createdAt: 'desc' }, take,
    include: { question: { select: { exam: true, year: true, originalQuestionNumber: true, questionText: true } } },
  });
  res.json(rows);
});

/** Research coverage tracker: what exists in the DB vs. what the source paper contains. */
api.get('/coverage', async (_req, res) => {
  const papers = await prisma.examPaper.findMany({ orderBy: [{ exam: 'asc' }, { year: 'asc' }], include: { questionPaper: true, answerKey: true } });
  const rows = await Promise.all(papers.map(async p => {
    const base = { examPaperId: p.id };
    const [extracted, official, independent, review, disputed, classified, noted, explained] = await Promise.all([
      prisma.question.count({ where: base }),
      prisma.question.count({ where: { ...base, verificationStatus: 'OFFICIALLY_VERIFIED' } }),
      prisma.question.count({ where: { ...base, verificationStatus: 'INDEPENDENTLY_VERIFIED' } }),
      prisma.question.count({ where: { ...base, verificationStatus: 'NEEDS_REVIEW' } }),
      prisma.question.count({ where: { ...base, verificationStatus: 'DISPUTED' } }),
      prisma.question.count({ where: { ...base, topics: { some: {} } } }),
      prisma.question.count({ where: { ...base, extractionNotes: { not: null } } }),
      prisma.question.count({ where: { ...base, explanation: { not: null } } }),
    ]);
    return {
      id: p.id, exam: p.exam, year: p.year, paper: p.paper, totalInSource: p.totalQuestions, extracted, verified: official + independent, official, independent,
      awaitingVerification: review, disputed, classified, withExtractionNotes: noted, explained,
      reconciled: extracted === p.totalQuestions, questionPaper: p.questionPaper?.url, answerKey: p.answerKey?.url ?? null,
    };
  }));
  res.json(rows);
});

// ---------- mock tests ----------
api.get('/mocks', async (_req, res) => {
  res.json(await prisma.mockTest.findMany({ orderBy: { createdAt: 'desc' }, include: { _count: { select: { questions: true } }, attempts: { where: { userId: USER_ID }, orderBy: { startedAt: 'desc' } } } }));
});

api.post('/mocks', async (req, res) => {
  const body = z.object({
    paperId: z.number().int().nullish(), year: z.number().int().nullish(), // year alone = CAPF Paper I (older clients)
    exam: z.enum(['CAPF', 'CDS-I', 'CDS-II', 'CDS', 'CSE']).nullish(), // 'CDS' = both CDS sittings
    size: z.number().int().min(5).max(200).default(125),
  }).parse(req.body ?? {});
  const full = body.paperId || body.year;
  let paper = body.paperId ? await prisma.examPaper.findUnique({ where: { id: body.paperId } })
    : body.year ? await prisma.examPaper.findUnique({ where: { exam_year_paper: { exam: 'CAPF', year: body.year, paper: 'I' } } }) : null;
  if (full && !paper) return void res.status(400).json({ error: `no such paper` });
  // Mock tests only use questions with a usable answer.
  const pool = await prisma.question.findMany({
    where: { isDropped: false, correctOption: { not: null }, ...(paper ? { examPaperId: paper.id } : body.exam ? { exam: examWhere(body.exam) } : {}) },
    select: { id: true, originalQuestionNumber: true }, orderBy: { originalQuestionNumber: 'asc' },
  });
  if (pool.length === 0) return void res.status(400).json({ error: 'no answerable questions available yet' });
  const picked = paper ? pool : shuffle(pool).slice(0, body.size);
  // Mixed mocks use the most recent paper's scheme of that exam (CAPF when mixing exams); full papers use their own.
  paper ??= await prisma.examPaper.findFirst({ where: { exam: examWhere(body.exam ?? 'CAPF') }, orderBy: { year: 'desc' } });
  const mock = await prisma.mockTest.create({ data: {
    title: full && paper ? `${paperLabel(paper)} (full paper)` : `Mixed ${body.exam ? body.exam + ' ' : ''}mock — ${picked.length} questions`,
    year: full ? paper!.year : null, durationMinutes: paper ? Math.round(paper.durationMinutes * picked.length / paper.totalQuestions) : 120,
    marksPerQuestion: paper ? paper.maxMarks / paper.totalQuestions : 2, negativeMarkFraction: paper?.negativeMarkFraction ?? 1 / 3,
    questions: { create: picked.map((q, i) => ({ questionId: q.id, position: i + 1 })) },
  } });
  res.status(201).json(mock);
});

api.get('/mocks/:id', async (req, res) => {
  const mock = await prisma.mockTest.findUnique({ where: { id: Number(req.params.id) }, include: { questions: { orderBy: { position: 'asc' }, include: { question: { include: questionInclude } } } } });
  if (!mock) return void res.status(404).json({ error: 'not found' });
  const { questions, ...rest } = mock;
  res.json({ ...rest, questions: questions.map(m => ({ position: m.position, ...toDto(m.question) })) });
});

api.post('/mocks/:id/attempts', async (req, res) => {
  const open = await prisma.mockAttempt.findFirst({ where: { userId: USER_ID, mockTestId: Number(req.params.id), submittedAt: null } });
  res.status(201).json(open ?? await prisma.mockAttempt.create({ data: { userId: USER_ID, mockTestId: Number(req.params.id) } }));
});

const responsesSchema = z.record(z.string(), z.object({ selected: letter.nullish(), review: z.boolean().optional() }));
api.put('/mock-attempts/:id', async (req, res) => {
  const responses = responsesSchema.parse(req.body.responses);
  const a = await prisma.mockAttempt.findUnique({ where: { id: Number(req.params.id) } });
  if (!a || a.submittedAt) return void res.status(409).json({ error: 'attempt not open' });
  res.json(await prisma.mockAttempt.update({ where: { id: a.id }, data: { responses } }));
});

api.post('/mock-attempts/:id/submit', async (req, res) => {
  const a = await prisma.mockAttempt.findUnique({ where: { id: Number(req.params.id) }, include: { mockTest: { include: { questions: { include: { question: true } } } } } });
  if (!a) return void res.status(404).json({ error: 'not found' });
  if (a.submittedAt) return void res.status(409).json({ error: 'already submitted' });
  const responses = responsesSchema.parse(req.body?.responses ?? a.responses);
  const qs = a.mockTest.questions.map(m => m.question);
  const result = scoreTest(qs.map(q => ({ correct: q.correctOption as Letter | null, dropped: q.isDropped, selected: responses[q.id]?.selected ?? null })), a.mockTest);
  const now = new Date();
  await prisma.$transaction(async tx => {
    for (const q of qs) {
      const sel = responses[q.id]?.selected ?? null;
      if (!sel) continue;
      const isCorrect = q.correctOption && !q.isDropped ? sel === q.correctOption : null;
      await tx.attempt.create({ data: { userId: USER_ID, questionId: q.id, selectedOption: sel, isCorrect, mode: 'mock', mockAttemptId: a.id } });
      await tx.userQuestionState.upsert({
        where: { userId_questionId: { userId: USER_ID, questionId: q.id } },
        create: { userId: USER_ID, questionId: q.id, attemptsCount: 1, correctCount: isCorrect ? 1 : 0, lastSelected: sel, lastIsCorrect: isCorrect, lastAttemptAt: now },
        update: { attemptsCount: { increment: 1 }, correctCount: { increment: isCorrect ? 1 : 0 }, lastSelected: sel, lastIsCorrect: isCorrect, lastAttemptAt: now },
      });
    }
    await tx.mockAttempt.update({ where: { id: a.id }, data: { responses, submittedAt: now, score: result.score, correct: result.correct, incorrect: result.incorrect, unanswered: result.unanswered } });
  });
  res.json(result);
});

api.get('/mock-attempts/:id', async (req, res) => {
  const a = await prisma.mockAttempt.findUnique({ where: { id: Number(req.params.id) }, include: { mockTest: { include: { questions: { orderBy: { position: 'asc' }, include: { question: { include: questionInclude } } } } } } });
  if (!a) return void res.status(404).json({ error: 'not found' });
  const submitted = !!a.submittedAt;
  res.json({ ...a, mockTest: { ...a.mockTest, questions: a.mockTest.questions.map(m => ({ position: m.position, ...toDto(m.question, submitted) })) } });
});

// ---------- progress backup ----------
api.get('/backup', async (_req, res) => {
  const [attempts, states, mockAttempts, reports] = await Promise.all([
    prisma.attempt.findMany({ where: { userId: USER_ID }, include: { question: { select: { exam: true, year: true, originalQuestionNumber: true } } } }),
    prisma.userQuestionState.findMany({ where: { userId: USER_ID }, include: { question: { select: { exam: true, year: true, originalQuestionNumber: true } } } }),
    prisma.mockAttempt.findMany({ where: { userId: USER_ID } }),
    prisma.errorReport.findMany(),
  ]);
  res.setHeader('Content-Disposition', `attachment; filename="capf-progress-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json({ version: 1, exportedAt: new Date(), attempts, states, mockAttempts, reports });
});

/** Restores attempts + flags. Questions are matched by (exam, year, original number), so a backup survives a DB rebuild. */
api.post('/backup/restore', async (req, res) => {
  const body = z.object({ version: z.literal(1), attempts: z.array(z.any()), states: z.array(z.any()) }).parse(req.body);
  const qs = await prisma.question.findMany({ select: { id: true, exam: true, year: true, originalQuestionNumber: true } });
  // Backups made before CDS was added have no exam: those are CAPF.
  const key = (q: { exam?: string; year: number; originalQuestionNumber: number }) => `${q.exam ?? 'CAPF'}-${q.year}-${q.originalQuestionNumber}`;
  const idOf = new Map(qs.map(q => [key(q), q.id]));
  let restoredAttempts = 0, restoredStates = 0, skipped = 0;
  await prisma.$transaction(async tx => {
    await tx.attempt.deleteMany({ where: { userId: USER_ID } });
    await tx.userQuestionState.deleteMany({ where: { userId: USER_ID } });
    for (const a of body.attempts) {
      const qid = idOf.get(key(a.question)); if (!qid) { skipped++; continue; }
      await tx.attempt.create({ data: { userId: USER_ID, questionId: qid, selectedOption: a.selectedOption, isCorrect: a.isCorrect, revealed: a.revealed, timeSpentSec: a.timeSpentSec, mode: a.mode, createdAt: new Date(a.createdAt) } });
      restoredAttempts++;
    }
    for (const s of body.states) {
      const qid = idOf.get(key(s.question)); if (!qid) { skipped++; continue; }
      await tx.userQuestionState.create({ data: {
        userId: USER_ID, questionId: qid, attemptsCount: s.attemptsCount, correctCount: s.correctCount, lastSelected: s.lastSelected, lastIsCorrect: s.lastIsCorrect,
        lastAttemptAt: s.lastAttemptAt ? new Date(s.lastAttemptAt) : null, bookmarked: s.bookmarked, markedForRevision: s.markedForRevision, markedForReview: s.markedForReview,
      } });
      restoredStates++;
    }
  }, { timeout: 120_000 });
  res.json({ restoredAttempts, restoredStates, skipped });
});

const examWhere = (e: string) => (e === 'CDS' ? { startsWith: 'CDS-' } : e);

export const paperLabel = (p: { exam: string; year: number; paper: string }) =>
  p.exam === 'CAPF' ? `CAPF ${p.year} Paper ${p.paper}` : `${p.exam.replace('-', ' ')} ${p.year} ${p.paper}`;

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
