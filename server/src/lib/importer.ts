import { z } from 'zod';
import type { PrismaClient } from '../generated/prisma/client.js';

const letter = z.enum(['A', 'B', 'C', 'D']);
const status = z.enum(['OFFICIALLY_VERIFIED', 'INDEPENDENTLY_VERIFIED', 'NEEDS_REVIEW', 'DISPUTED']);
const text = z.string().trim().min(1);

const source = z.object({
  title: text,
  url: z.url(),
  archiveUrl: z.url().nullish(),
  localPath: z.string().nullish(),
  sha256: z.string().nullish(),
  isOfficial: z.boolean(),
  series: z.string().nullish(),
});

export const questionSchema = z.object({
  n: z.number().int().positive(),
  text,
  options: z.object({ A: text, B: text, C: text, D: text }),
  answer: letter.nullable(),
  dropped: z.boolean().default(false),
  answerSource: z.string().nullish(),
  status,
  explanation: z.string().trim().min(1).nullish(),
  topics: z.array(z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/, 'topic must be subject/chapter/topic slug')).min(1),
  notes: z.string().nullish(),
  hasFigure: z.boolean().default(false),
});

export const EXAMS = ['CAPF', 'CDS-I', 'CDS-II', 'CSE'] as const;
export const examSchema = z.enum(EXAMS);

export const paperFileSchema = z.object({
  exam: examSchema.default('CAPF'),
  year: z.number().int().min(2000).max(2100),
  paper: z.string().default('I'),
  title: z.string().trim().min(1).default('General Ability and Intelligence'),
  totalQuestions: z.number().int().positive(),
  maxMarks: z.number().positive(),
  durationMinutes: z.number().int().positive().default(120),
  negativeMarkFraction: z.number().min(0).max(1),
  series: z.string().nullish(),
  notes: z.string().nullish(),
  questionPaper: source,
  answerKey: source.nullish(),
  questions: z.array(questionSchema),
});

export type PaperFile = z.infer<typeof paperFileSchema>;
export type ImportResult = { ok: boolean; errors: string[]; imported: number; year?: number };

type RuleInput = { answer: string | null; status: string; dropped: boolean; answerSource?: string | null };
/** Per-question rules shared by file import and the admin editor. */
export function questionRuleErrors(q: RuleInput, hasOfficialKey: boolean): string[] {
  const e: string[] = [];
  if (q.status === 'OFFICIALLY_VERIFIED' && !q.answer) e.push('OFFICIALLY_VERIFIED needs an answer');
  if (q.status === 'OFFICIALLY_VERIFIED' && !hasOfficialKey) e.push('OFFICIALLY_VERIFIED needs an official answer key source');
  if (q.status === 'INDEPENDENTLY_VERIFIED' && (!q.answer || !q.answerSource)) e.push('INDEPENDENTLY_VERIFIED needs answer and answerSource');
  if (q.dropped && q.status !== 'DISPUTED') e.push('dropped questions must be DISPUTED');
  if (q.dropped && q.answer) e.push('dropped questions must have answer null');
  return e;
}

/** Business rules beyond the shape: these are what keep unverified data out of the verified bank. */
export function validatePaper(raw: unknown, topicSlugs: Set<string>): { data?: PaperFile; errors: string[] } {
  const parsed = paperFileSchema.safeParse(raw);
  if (!parsed.success) return { errors: parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`) };
  const d = parsed.data;
  const errors: string[] = [];
  const seen = new Set<number>();
  for (const q of d.questions) {
    const at = `Q${q.n}`;
    if (seen.has(q.n)) errors.push(`${at}: duplicate question number`);
    seen.add(q.n);
    if (q.n > d.totalQuestions) errors.push(`${at}: number exceeds totalQuestions ${d.totalQuestions}`);
    for (const t of q.topics) if (!topicSlugs.has(t)) errors.push(`${at}: unknown topic "${t}"`);
    errors.push(...questionRuleErrors(q, !!d.answerKey?.isOfficial).map(e => `${at}: ${e}`));
  }
  return errors.length ? { errors } : { data: d, errors };
}

export async function topicSlugMap(prisma: PrismaClient) {
  const topics = await prisma.topic.findMany({ include: { chapter: { include: { subject: true } } } });
  return new Map(topics.map(t => [`${t.chapter.subject.slug}/${t.chapter.slug}/${t.slug}`, t.id]));
}

async function upsertSource(prisma: PrismaClient, year: number, kind: 'QUESTION_PAPER' | 'ANSWER_KEY', s: z.infer<typeof source>) {
  const data = { year, kind, title: s.title, url: s.url, archiveUrl: s.archiveUrl ?? null, localPath: s.localPath ?? null, sha256: s.sha256 ?? null, isOfficial: s.isOfficial, series: s.series ?? null };
  return prisma.sourceDocument.upsert({ where: { url: s.url }, create: data, update: data });
}

/** All-or-nothing import of one paper file. Re-importing updates in place and logs answer changes. */
export async function importPaper(prisma: PrismaClient, raw: unknown): Promise<ImportResult> {
  const slugs = await topicSlugMap(prisma);
  const { data: d, errors } = validatePaper(raw, new Set(slugs.keys()));
  if (!d) return { ok: false, errors, imported: 0 };

  await prisma.$transaction(async tx => {
    const db = tx as unknown as PrismaClient;
    const qp = await upsertSource(db, d.year, 'QUESTION_PAPER', d.questionPaper);
    const ak = d.answerKey ? await upsertSource(db, d.year, 'ANSWER_KEY', d.answerKey) : null;
    const paperData = {
      title: d.title, totalQuestions: d.totalQuestions, maxMarks: d.maxMarks, durationMinutes: d.durationMinutes,
      negativeMarkFraction: d.negativeMarkFraction, series: d.series ?? null, notes: d.notes ?? null,
      questionPaperId: qp.id, answerKeyId: ak?.id ?? null,
    };
    const paper = await tx.examPaper.upsert({
      where: { exam_year_paper: { exam: d.exam, year: d.year, paper: d.paper } },
      create: { exam: d.exam, year: d.year, paper: d.paper, ...paperData }, update: paperData,
    });

    for (const q of d.questions) {
      const fields = {
        exam: d.exam, year: d.year, questionText: q.text, optionA: q.options.A, optionB: q.options.B, optionC: q.options.C, optionD: q.options.D,
        correctOption: q.answer, isDropped: q.dropped, explanation: q.explanation ?? null, answerSource: q.answerSource ?? null,
        verificationStatus: q.status, extractionNotes: q.notes ?? null, hasFigure: q.hasFigure,
      };
      const key = { examPaperId_originalQuestionNumber: { examPaperId: paper.id, originalQuestionNumber: q.n } };
      const prev = await tx.question.findUnique({ where: key });
      const saved = await tx.question.upsert({ where: key, create: { examPaperId: paper.id, originalQuestionNumber: q.n, ...fields }, update: fields });
      if (!prev || prev.correctOption !== q.answer || prev.verificationStatus !== q.status) {
        await tx.answerVerification.create({ data: {
          questionId: saved.id, answer: q.answer, status: q.status,
          method: q.status === 'OFFICIALLY_VERIFIED' ? 'official-key' : 'import', source: q.answerSource ?? null,
          notes: prev ? `changed from ${prev.correctOption ?? '-'} / ${prev.verificationStatus}` : 'initial import',
        } });
      }
      await tx.questionTopic.deleteMany({ where: { questionId: saved.id } });
      await tx.questionTopic.createMany({ data: q.topics.map((t, i) => ({ questionId: saved.id, topicId: slugs.get(t)!, isPrimary: i === 0 })) });
    }
  }, { timeout: 120_000 });
  return { ok: true, errors: [], imported: d.questions.length, year: d.year };
}
