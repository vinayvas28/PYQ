import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/db.js';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { fixturePaper } from './fixture.js';

const api = request(app);
let ids: Record<number, number> = {};

beforeAll(async () => {
  await prisma.user.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
  const r = await api.post('/api/admin/import/json').send(fixturePaper());
  expect(r.body).toMatchObject({ ok: true, imported: 4 });
  const qs = await prisma.question.findMany({ where: { year: 2099 } });
  ids = Object.fromEntries(qs.map(q => [q.originalQuestionNumber, q.id]));
});

describe('question bank', () => {
  it('retrieves questions with classification but hides the answer', async () => {
    const r = await api.get('/api/questions?year=2099');
    expect(r.body.total).toBe(4);
    const q1 = r.body.items.find((i: any) => i.number === 1);
    expect(q1.correctOption).toBeUndefined();
    expect(q1.explanation).toBeUndefined();
    expect(q1.tags[0]).toMatchObject({ primary: true, subject: 'History', chapter: 'Ancient History', topic: 'Buddhism' });
  });
  it('filters by subject/topic and searches text', async () => {
    const tax = (await api.get('/api/taxonomy')).body;
    const physics = tax.find((s: any) => s.slug === 'physics');
    expect((await api.get(`/api/questions?subjectId=${physics.id}`)).body.total).toBe(2);
    expect((await api.get('/api/questions?q=question 3&year=2099')).body.total).toBe(1);
    expect((await api.get('/api/questions?q=buddhism')).body.total).toBe(2);
  });
  it('keeps a CDS paper of the same year separate and filters by exam', async () => {
    const cds = { ...fixturePaper(), exam: 'CDS-I', paper: 'GK' };
    expect((await api.post('/api/admin/import/json').send(cds)).body).toMatchObject({ ok: true, imported: 4 });
    try {
      expect((await api.get('/api/questions?year=2099')).body.total).toBe(8);
      const r = (await api.get('/api/questions?year=2099&exam=CDS-I')).body;
      expect(r.total).toBe(4);
      expect(r.items[0].exam).toBe('CDS-I');
      expect((await api.get('/api/questions?year=2099&exam=CAPF')).body.total).toBe(4);
    } finally {
      const p = await prisma.examPaper.findFirstOrThrow({ where: { exam: 'CDS-I', year: 2099 } });
      await prisma.question.deleteMany({ where: { examPaperId: p.id } });
      await prisma.examPaper.delete({ where: { id: p.id } });
    }
  });
  it('rejects an invalid import without touching the bank', async () => {
    const bad = fixturePaper(); bad.year = 2098; bad.questions[0].options.A = '';
    const r = await api.post('/api/admin/import/json').send(bad);
    expect(r.status).toBe(400);
    expect(await prisma.examPaper.count({ where: { year: 2098 } })).toBe(0);
  });
});

describe('attempts and progress', () => {
  it('evaluates incorrect then correct, keeping both attempts', async () => {
    const wrong = await api.post(`/api/questions/${ids[1]}/reveal`).send({ selected: 'B', timeSpentSec: 12 });
    expect(wrong.body).toMatchObject({ isCorrect: false, correctOption: 'A', explanation: 'Explanation 1' });
    expect((await api.get('/api/questions?progress=incorrect&year=2099')).body.total).toBe(1);

    const right = await api.post(`/api/questions/${ids[1]}/reveal`).send({ selected: 'A' });
    expect(right.body.isCorrect).toBe(true);
    const hist = (await api.get(`/api/questions/${ids[1]}/attempts`)).body;
    expect(hist.map((h: any) => h.isCorrect)).toEqual([true, false]);
    expect((await api.get('/api/questions?progress=incorrect&year=2099')).body.total).toBe(0);
    expect((await api.get('/api/questions?progress=correct&year=2099')).body.total).toBe(1);
  });
  it('reveal without selecting is logged but not counted as attempted', async () => {
    await api.post(`/api/questions/${ids[3]}/reveal`).send({});
    expect((await api.get('/api/questions?progress=unattempted&year=2099')).body.total).toBe(3);
  });
  it('dropped question attempt has no correctness', async () => {
    const r = await api.post(`/api/questions/${ids[4]}/reveal`).send({ selected: 'A' });
    expect(r.body).toMatchObject({ isCorrect: null, isDropped: true });
  });
  it('bookmarks and revision markers', async () => {
    await api.put(`/api/questions/${ids[2]}/state`).send({ bookmarked: true });
    await api.put(`/api/questions/${ids[3]}/state`).send({ markedForRevision: true });
    expect((await api.get('/api/questions?progress=bookmarked')).body.total).toBe(1);
    expect((await api.get('/api/questions?progress=revision')).body.total).toBe(2);
    await api.put(`/api/questions/${ids[2]}/state`).send({ bookmarked: false });
    expect((await api.get('/api/questions?progress=bookmarked')).body.total).toBe(0);
  });
  it('computes accuracy from latest results and historical accuracy from all attempts', async () => {
    const s = (await api.get('/api/stats')).body;
    expect(s).toMatchObject({ attempted: 2, correct: 1, incorrect: 0, accuracy: 100, historicalAccuracy: 50 });
    expect(s.subjects.find((x: any) => x.name === 'History')).toMatchObject({ total: 2, attempted: 1, correct: 1 });
  });
  it('persists across a fresh database connection (browser refresh / restart)', async () => {
    const other = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
    expect(await other.attempt.count({ where: { questionId: ids[1] } })).toBe(2);
    await other.$disconnect();
  });
});

describe('mock tests', () => {
  it('scores a full-year mock with that year\'s negative marking, excluding dropped questions', async () => {
    const mock = (await api.post('/api/mocks').send({ year: 2099 })).body;
    expect(mock).toMatchObject({ marksPerQuestion: 2, negativeMarkFraction: 1 / 3 });
    const detail = (await api.get(`/api/mocks/${mock.id}`)).body;
    expect(detail.questions).toHaveLength(3);
    expect(detail.questions[0].correctOption).toBeUndefined();
    const att = (await api.post(`/api/mocks/${mock.id}/attempts`)).body;
    const responses = { [ids[1]]: { selected: 'A' }, [ids[2]]: { selected: 'C' } };
    await api.put(`/api/mock-attempts/${att.id}`).send({ responses });
    const result = (await api.post(`/api/mock-attempts/${att.id}/submit`).send({})).body;
    expect(result).toMatchObject({ correct: 1, incorrect: 1, unanswered: 1, score: 1.33 });
    const after = (await api.get(`/api/mock-attempts/${att.id}`)).body;
    expect(after.mockTest.questions[0].correctOption).toBe('A');
    expect((await api.post(`/api/mock-attempts/${att.id}/submit`).send({})).status).toBe(409);
  });
});

describe('admin', () => {
  it('CSV import updates an existing paper and enforces rules', async () => {
    const header = 'number,question,option_a,option_b,option_c,option_d,answer,dropped,status,answer_source,explanation,topics,notes,has_figure';
    const ok = await api.post('/api/admin/import/csv').send({ year: 2099, csv: `${header}\n5,"TEST, csv question",a,b,c,d,D,false,OFFICIALLY_VERIFIED,key,,history/ancient/buddhism,,false` });
    expect(ok.body).toMatchObject({ ok: true, imported: 1 });
    const bad = await api.post('/api/admin/import/csv').send({ year: 2099, csv: `${header}\n5,q,a,b,c,d,,false,OFFICIALLY_VERIFIED,,,history/ancient/buddhism,,false` });
    expect(bad.status).toBe(400);
  });
  it('edits answers with an audit trail and blocks invalid status', async () => {
    const q = (await api.get(`/api/admin/questions/${ids[2]}`)).body;
    const base = { questionText: q.questionText, optionA: 'a', optionB: 'b', optionC: 'c', optionD: 'd', correctOption: 'C', isDropped: false, explanation: null, answerSource: 'manual', verificationStatus: 'DISPUTED', extractionNotes: null, hasFigure: false, topicIds: [q.topics[0].topicId] };
    expect((await api.put(`/api/admin/questions/${ids[2]}`).send(base)).status).toBe(200);
    const after = (await api.get(`/api/admin/questions/${ids[2]}`)).body;
    expect(after.verifications[0]).toMatchObject({ answer: 'C', status: 'DISPUTED', method: 'manual-edit' });
    expect((await api.put(`/api/admin/questions/${ids[2]}`).send({ ...base, verificationStatus: 'INDEPENDENTLY_VERIFIED', answerSource: null })).status).toBe(400);
  });
  it('exports and coverage reconcile', async () => {
    const csv = await api.get('/api/admin/export?format=csv');
    expect(csv.text).toContain('TEST, csv question');
    const cov = (await api.get('/api/coverage')).body.find((c: any) => c.year === 2099);
    expect(cov).toMatchObject({ totalInSource: 5, extracted: 5, reconciled: true, disputed: 2 });
  });
  it('backup round-trips progress', async () => {
    const backup = (await api.get('/api/backup')).body;
    const before = await prisma.attempt.count();
    const r = (await api.post('/api/backup/restore').send(backup)).body;
    expect(r.restoredAttempts).toBe(before);
    expect(await prisma.attempt.count()).toBe(before);
  });
});
