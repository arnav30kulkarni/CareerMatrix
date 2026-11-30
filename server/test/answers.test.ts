import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { validateSectionAnswers } from '../src/domain/answers.js';

const q1 = randomUUID();
const q2 = randomUUID();
const opts1 = [randomUUID(), randomUUID(), randomUUID()];
const opts2 = [randomUUID(), randomUUID()];
const items = [
  { questionId: q1, optionIds: opts1 },
  { questionId: q2, optionIds: opts2 },
];

describe('validateSectionAnswers: aptitude', () => {
  it('accepts one valid option per question', () => {
    const r = validateSectionAnswers('APTITUDE', items, [
      { questionId: q1, optionIds: [opts1[0]!] },
      { questionId: q2, optionIds: [opts2[1]!] },
    ]);
    expect(r.ok).toBe(true);
  });

  it('rejects a section with a skipped question', () => {
    const r = validateSectionAnswers('APTITUDE', items, [{ questionId: q1, optionIds: [opts1[0]!] }]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problems).toEqual([expect.objectContaining({ questionId: q2, reason: 'MISSING' })]);
  });

  it('rejects two answers to a single-choice question', () => {
    const r = validateSectionAnswers('APTITUDE', items, [
      { questionId: q1, optionIds: [opts1[0]!, opts1[1]!] },
      { questionId: q2, optionIds: [opts2[0]!] },
    ]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problems[0]!.reason).toBe('WRONG_SHAPE');
  });

  it("rejects an option borrowed from another question", () => {
    const r = validateSectionAnswers('APTITUDE', items, [
      { questionId: q1, optionIds: [opts2[0]!] },
      { questionId: q2, optionIds: [opts2[0]!] },
    ]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problems[0]).toMatchObject({ questionId: q1, reason: 'INVALID_OPTION' });
  });

  it('rejects questions from outside the section and duplicates', () => {
    const r = validateSectionAnswers('APTITUDE', items, [
      { questionId: q1, optionIds: [opts1[0]!] },
      { questionId: q1, optionIds: [opts1[1]!] },
      { questionId: q2, optionIds: [opts2[0]!] },
      { questionId: randomUUID(), optionIds: [opts1[0]!] },
    ]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problems.map((p) => p.reason).sort()).toEqual(['DUPLICATE', 'UNKNOWN_QUESTION']);
  });
});

describe('validateSectionAnswers: likert', () => {
  const likertItems = items.map((i) => ({ ...i, optionIds: [] }));

  it('accepts values 1-5', () => {
    const r = validateSectionAnswers('LIKERT', likertItems, [
      { questionId: q1, value: 1 },
      { questionId: q2, value: 5 },
    ]);
    expect(r.ok).toBe(true);
  });

  it('rejects out-of-range and missing values', () => {
    const r = validateSectionAnswers('LIKERT', likertItems, [
      { questionId: q1, value: 0 },
      { questionId: q2 },
    ]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problems).toHaveLength(2);
  });
});

describe('validateSectionAnswers: multiselect', () => {
  it('requires at least one selection', () => {
    const r = validateSectionAnswers('MULTISELECT', [items[0]!], [{ questionId: q1, optionIds: [] }]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problems[0]!.reason).toBe('MISSING');
  });

  it('accepts several distinct options', () => {
    const r = validateSectionAnswers('MULTISELECT', [items[0]!], [{ questionId: q1, optionIds: [opts1[0]!, opts1[2]!] }]);
    expect(r.ok).toBe(true);
  });
});
