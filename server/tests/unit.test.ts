import { describe, expect, it } from 'vitest';
import { scoreTest, accuracy } from '../src/lib/scoring.js';
import { parseCsv, toCsv } from '../src/lib/csv.js';
import { validatePaper } from '../src/lib/importer.js';
import { fixturePaper } from './fixture.js';

describe('scoring', () => {
  const scheme = { marksPerQuestion: 2, negativeMarkFraction: 1 / 3 };
  it('awards marks, applies negative marking, ignores unanswered', () => {
    const r = scoreTest([
      { correct: 'A', dropped: false, selected: 'A' },
      { correct: 'B', dropped: false, selected: 'C' },
      { correct: 'C', dropped: false, selected: null },
    ], scheme);
    expect(r).toMatchObject({ correct: 1, incorrect: 1, unanswered: 1, score: 1.33, maxScore: 6 });
  });
  it('excludes dropped and unknown-answer questions', () => {
    const r = scoreTest([{ correct: null, dropped: true, selected: 'A' }, { correct: null, dropped: false, selected: 'B' }], scheme);
    expect(r).toMatchObject({ correct: 0, incorrect: 0, excluded: 2, score: 0, maxScore: 0 });
  });
  it('negative marking is configurable', () => {
    expect(scoreTest([{ correct: 'A', dropped: false, selected: 'B' }], { marksPerQuestion: 2, negativeMarkFraction: 0 }).score).toBe(0);
  });
  it('accuracy', () => { expect(accuracy(2, 3)).toBe(66.67); expect(accuracy(0, 0)).toBe(0); });
});

describe('csv', () => {
  it('round-trips quotes, commas and newlines', () => {
    const rows = [{ a: 'x, "y"', b: 'line1\nline2' }, { a: 'plain', b: '' }];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
});

describe('paper validation', () => {
  const slugs = new Set(['history/ancient/buddhism', 'physics/optics/reflection']);
  it('accepts a valid file', () => { expect(validatePaper(fixturePaper(), slugs).errors).toEqual([]); });
  it('rejects OFFICIALLY_VERIFIED without an official key', () => {
    const p = fixturePaper(); p.answerKey = null;
    expect(validatePaper(p, slugs).errors.join()).toMatch(/official answer key/);
  });
  it('rejects missing options, duplicates, unknown topics, dropped-with-answer', () => {
    const p = fixturePaper();
    p.questions[0].options.D = '';
    p.questions.push({ ...p.questions[1] });
    p.questions[1].topics = ['history/ancient/nope'];
    p.questions[2].dropped = true; p.questions[2].status = 'DISPUTED';
    const e = validatePaper(p, slugs).errors.join('\n');
    expect(e).toMatch(/options.D/);
  });
  it('reports business-rule errors', () => {
    const p = fixturePaper();
    p.questions.push({ ...p.questions[1] });
    p.questions[1].topics = ['history/ancient/nope'];
    p.questions[2] = { ...p.questions[2], dropped: true, status: 'DISPUTED', answer: 'A' };
    const e = validatePaper(p, slugs).errors.join('\n');
    expect(e).toMatch(/duplicate question number/);
    expect(e).toMatch(/unknown topic/);
    expect(e).toMatch(/dropped questions must have answer null/);
  });
});
