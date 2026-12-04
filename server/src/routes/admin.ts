import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { examSchema, importPaper, questionRuleErrors, topicSlugMap } from '../lib/importer.js';
import { parseCsv, toCsv } from '../lib/csv.js';

export const admin = Router();
const letter = z.enum(['A', 'B', 'C', 'D']);
const status = z.enum(['OFFICIALLY_VERIFIED', 'INDEPENDENTLY_VERIFIED', 'NEEDS_REVIEW', 'DISPUTED']);
const text = z.string().trim().min(1);

const editSchema = z.object({
  questionText: text, optionA: text, optionB: text, optionC: text, optionD: text,
  correctOption: letter.nullable(), isDropped: z.boolean(), explanation: z.string().trim().nullable(),
  answerSource: z.string().trim().nullable(), verificationStatus: status, extractionNotes: z.string().trim().nullable(),
  hasFigure: z.boolean(), topicIds: z.array(z.number().int()).min(1), // first = primary
});

async function checkRules(examPaperId: number, d: { correctOption: string | null; verificationStatus: string; isDropped: boolean; answerSource: string | null }) {
  const paper = await prisma.examPaper.findUnique({ where: { id: examPaperId }, include: { answerKey: true } });
  return questionRuleErrors({ answer: d.correctOption, status: d.verificationStatus, dropped: d.isDropped, answerSource: d.answerSource }, !!paper?.answerKey?.isOfficial);
}

async function saveQuestion(id: number | null, examPaperId: number, n: number, d: z.infer<typeof editSchema>, method: string) {
  const { topicIds, ...fields } = d;
  const clean = { ...fields, explanation: fields.explanation || null, answerSource: fields.answerSource || null, extractionNotes: fields.extractionNotes || null };
  return prisma.$transaction(async tx => {
    const prev = id ? await tx.question.findUnique({ where: { id } }) : null;
    const paper = await tx.examPaper.findUniqueOrThrow({ where: { id: examPaperId } });
    const q = id
      ? await tx.question.update({ where: { id }, data: clean })
      : await tx.question.create({ data: { ...clean, examPaperId, exam: paper.exam, year: paper.year, originalQuestionNumber: n } });
    if (!prev || prev.correctOption !== q.correctOption || prev.verificationStatus !== q.verificationStatus) {
      await tx.answerVerification.create({ data: { questionId: q.id, answer: q.correctOption, status: q.verificationStatus, method, source: q.answerSource,
        notes: prev ? `changed from ${prev.correctOption ?? '-'} / ${prev.verificationStatus}` : 'created manually' } });
    }
    await tx.questionTopic.deleteMany({ where: { questionId: q.id } });
    await tx.questionTopic.createMany({ data: [...new Set(topicIds)].map((t, i) => ({ questionId: q.id, topicId: t, isPrimary: i === 0 })) });
    return q;
  });
}

admin.post('/questions', async (req, res) => {
  const { exam, ...body } = editSchema.extend({ exam: examSchema.default('CAPF'), year: z.number().int(), number: z.number().int().positive() }).parse(req.body);
  const paper = await prisma.examPaper.findFirst({ where: { exam, year: body.year } });
  if (!paper) return void res.status(400).json({ errors: [`No ${exam} paper for ${body.year}. Import the paper metadata (JSON) first so the question has source provenance.`] });
  if (body.number > paper.totalQuestions) return void res.status(400).json({ errors: [`number exceeds ${paper.totalQuestions}`] });
  const errors = await checkRules(paper.id, body);
  if (errors.length) return void res.status(400).json({ errors });
  const exists = await prisma.question.findUnique({ where: { examPaperId_originalQuestionNumber: { examPaperId: paper.id, originalQuestionNumber: body.number } } });
  if (exists) return void res.status(409).json({ errors: [`Q${body.number} of ${exam} ${body.year} already exists (id ${exists.id})`] });
  res.status(201).json(await saveQuestion(null, paper.id, body.number, body, 'manual-create'));
});

admin.get('/questions/:id', async (req, res) => {
  const q = await prisma.question.findUnique({ where: { id: Number(req.params.id) }, include: { topics: { orderBy: { isPrimary: 'desc' } }, verifications: { orderBy: { createdAt: 'desc' } }, reports: true } });
  if (!q) return void res.status(404).json({ error: 'not found' });
  res.json(q);
});

admin.put('/questions/:id', async (req, res) => {
  const id = Number(req.params.id);
  const body = editSchema.parse(req.body);
  const q = await prisma.question.findUnique({ where: { id } });
  if (!q) return void res.status(404).json({ errors: ['not found'] });
  const errors = await checkRules(q.examPaperId, body);
  if (errors.length) return void res.status(400).json({ errors });
  res.json(await saveQuestion(id, q.examPaperId, q.originalQuestionNumber, body, 'manual-edit'));
});

admin.delete('/questions/:id', async (req, res) => {
  const id = Number(req.params.id);
  await prisma.mockTestQuestion.deleteMany({ where: { questionId: id } });
  await prisma.question.delete({ where: { id } });
  res.status(204).end();
});

admin.get('/review-queue', async (_req, res) => {
  res.json(await prisma.question.findMany({
    where: { OR: [{ verificationStatus: { in: ['NEEDS_REVIEW', 'DISPUTED'] } }, { reports: { some: { resolved: false } } }, { explanation: null }] },
    orderBy: [{ year: 'desc' }, { originalQuestionNumber: 'asc' }], take: 500,
    select: { id: true, exam: true, year: true, originalQuestionNumber: true, questionText: true, verificationStatus: true, explanation: true, extractionNotes: true, reports: { where: { resolved: false } } },
  }));
});

admin.put('/reports/:id', async (req, res) => {
  res.json(await prisma.errorReport.update({ where: { id: Number(req.params.id) }, data: { resolved: z.boolean().parse(req.body.resolved) } }));
});

/** Near-duplicate detection on normalised question text (same question repeated across years, or double entry). */
admin.get('/duplicates', async (_req, res) => {
  const qs = await prisma.question.findMany({ select: { id: true, exam: true, year: true, originalQuestionNumber: true, questionText: true } });
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const groups = new Map<string, typeof qs>();
  for (const q of qs) { const k = norm(q.questionText).slice(0, 160); groups.set(k, [...(groups.get(k) ?? []), q]); }
  res.json([...groups.values()].filter(g => g.length > 1));
});

// ---------- import ----------
admin.post('/import/json', async (req, res) => {
  const r = await importPaper(prisma, req.body);
  res.status(r.ok ? 200 : 400).json(r);
});

/**
 * CSV adds/updates questions of a paper that already exists (paper metadata + sources come from a JSON import,
 * so CSV rows can never enter the bank without provenance). Columns: see DATA_IMPORT_GUIDE.md.
 */
admin.post('/import/csv', async (req, res) => {
  const { exam, year, csv } = z.object({ exam: examSchema.default('CAPF'), year: z.number().int(), csv: z.string().min(1) }).parse(req.body);
  const paper = await prisma.examPaper.findFirst({ where: { exam, year }, include: { questionPaper: true, answerKey: true } });
  if (!paper?.questionPaper) return void res.status(400).json({ ok: false, errors: [`Import the ${exam} ${year} paper JSON (with sources) first.`] });
  const rows = parseCsv(csv);
  const src = (s: NonNullable<typeof paper.answerKey>) => ({ title: s.title, url: s.url, archiveUrl: s.archiveUrl, localPath: s.localPath, sha256: s.sha256, isOfficial: s.isOfficial, series: s.series });
  const file = {
    exam, year, paper: paper.paper, totalQuestions: paper.totalQuestions, maxMarks: paper.maxMarks, durationMinutes: paper.durationMinutes,
    negativeMarkFraction: paper.negativeMarkFraction, series: paper.series, notes: paper.notes,
    questionPaper: src(paper.questionPaper), answerKey: paper.answerKey ? src(paper.answerKey) : null,
    questions: rows.map(r => ({
      n: Number(r.number), text: r.question, options: { A: r.option_a, B: r.option_b, C: r.option_c, D: r.option_d },
      answer: r.answer || null, dropped: r.dropped === 'true', answerSource: r.answer_source || null, status: r.status,
      explanation: r.explanation || null, topics: (r.topics ?? '').split(';').map(s => s.trim()).filter(Boolean),
      notes: r.notes || null, hasFigure: r.has_figure === 'true',
    })),
  };
  const r = await importPaper(prisma, file);
  res.status(r.ok ? 200 : 400).json(r);
});

// ---------- export ----------
admin.get('/export', async (req, res) => {
  const format = req.query.format === 'csv' ? 'csv' : 'json';
  const slugs = await topicSlugMap(prisma);
  const slugOf = new Map([...slugs].map(([s, id]) => [id, s]));
  const papers = await prisma.examPaper.findMany({ orderBy: [{ exam: 'asc' }, { year: 'asc' }], include: { questionPaper: true, answerKey: true, questions: { orderBy: { originalQuestionNumber: 'asc' }, include: { topics: { orderBy: { isPrimary: 'desc' } } } } } });
  const qOut = (q: (typeof papers)[number]['questions'][number]) => ({
    n: q.originalQuestionNumber, text: q.questionText, options: { A: q.optionA, B: q.optionB, C: q.optionC, D: q.optionD },
    answer: q.correctOption, dropped: q.isDropped, answerSource: q.answerSource, status: q.verificationStatus, explanation: q.explanation,
    topics: q.topics.map(t => slugOf.get(t.topicId)!), notes: q.extractionNotes, hasFigure: q.hasFigure,
  });
  const stamp = new Date().toISOString().slice(0, 10);
  if (format === 'json') {
    const strip = (s: (typeof papers)[number]['questionPaper']) => s && { title: s.title, url: s.url, archiveUrl: s.archiveUrl, localPath: s.localPath, sha256: s.sha256, isOfficial: s.isOfficial, series: s.series };
    res.setHeader('Content-Disposition', `attachment; filename="capf-question-bank-${stamp}.json"`);
    return void res.json(papers.map(p => ({ exam: p.exam, year: p.year, paper: p.paper, title: p.title, totalQuestions: p.totalQuestions, maxMarks: p.maxMarks, durationMinutes: p.durationMinutes,
      negativeMarkFraction: p.negativeMarkFraction, series: p.series, notes: p.notes, questionPaper: strip(p.questionPaper), answerKey: strip(p.answerKey), questions: p.questions.map(qOut) })));
  }
  const rows = papers.flatMap(p => p.questions.map(q => { const o = qOut(q); return {
    exam: p.exam, year: p.year, number: o.n, question: o.text, option_a: o.options.A, option_b: o.options.B, option_c: o.options.C, option_d: o.options.D,
    answer: o.answer ?? '', dropped: String(o.dropped), status: o.status, answer_source: o.answerSource ?? '', explanation: o.explanation ?? '',
    topics: o.topics.join(';'), notes: o.notes ?? '', has_figure: String(o.hasFigure),
  }; }));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="capf-question-bank-${stamp}.csv"`);
  res.send(toCsv(rows));
});
