import { describe, expect, it } from 'vitest';
import { setA } from '../prisma/data/setA.js';
import { setB } from '../prisma/data/setB.js';
import { setC } from '../prisma/data/setC.js';
import { questionSetSchema } from '../src/domain/questionSetSchema.js';
import { shuffle } from '../src/lib/shuffle.js';

const SETS = [setA, setB, setC];

describe('seed question sets', () => {
  it.each(SETS)('$code passes validation', (set) => {
    const r = questionSetSchema.safeParse(set);
    if (!r.success) console.error(r.error.issues);
    expect(r.success).toBe(true);
  });

  it('no aptitude question appears in two sets', () => {
    // Language prompts like "Choose the correctly spelled word." repeat on purpose with different options.
    const texts = SETS.flatMap((s) => [...s.sections.MATH, ...s.sections.SCIENCE, ...s.sections.COMMERCE].map((q) => q.text));
    expect(texts.length).toBe(new Set(texts).size);
  });

  it('no likert statement appears in two sets', () => {
    const texts = SETS.flatMap((s) =>
      [s.sections.CREATIVITY, s.sections.PERSONALITY, s.sections.LEADERSHIP, s.sections.EQ, s.sections.TECHNICAL].flat().map((q) => q.text),
    );
    expect(texts.length).toBe(new Set(texts).size);
  });
});

describe('questionSetSchema rules', () => {
  it('rejects a correct index past the options', () => {
    const bad = structuredClone(setA);
    bad.sections.MATH[0]!.correct = 9;
    expect(questionSetSchema.safeParse(bad).success).toBe(false);
  });

  it('rejects an interest tag that is not a score dimension', () => {
    const bad = structuredClone(setA) as unknown as { sections: { INTEREST: { options: { tags: string[] }[] }[] } };
    bad.sections.INTEREST[0]!.options[0]!.tags = ['cooking'];
    expect(questionSetSchema.safeParse(bad).success).toBe(false);
  });

  it('rejects a set missing a section', () => {
    const { EQ: _eq, ...rest } = setA.sections;
    expect(questionSetSchema.safeParse({ ...setA, sections: rest }).success).toBe(false);
  });
});

describe('shuffle', () => {
  it('keeps every element and does not mutate the input', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8];
    const out = shuffle(input);
    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect([...out].sort()).toEqual(input);
  });

  it('produces different orders across calls', () => {
    const input = Array.from({ length: 10 }, (_, i) => i);
    const seen = new Set(Array.from({ length: 20 }, () => shuffle(input).join(',')));
    expect(seen.size).toBeGreaterThan(1);
  });
});
