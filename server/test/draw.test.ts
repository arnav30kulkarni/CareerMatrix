import { describe, expect, it } from 'vitest';
import { drawSection, type BankQuestion } from '../src/domain/draw.js';

const bank = (n: number, reverseIds: number[] = []): BankQuestion[] =>
  Array.from({ length: n }, (_, i) => ({ id: `q${i}`, category: 'MATH', reverse: reverseIds.includes(i) }));

const ids = (qs: BankQuestion[]) => qs.map((q) => q.id).sort();

describe('drawSection', () => {
  it('draws the requested number of distinct questions', () => {
    const drawn = drawSection(bank(15), 5, new Map());
    expect(drawn).toHaveLength(5);
    expect(new Set(ids(drawn)).size).toBe(5);
  });

  it('draws everything when the pool is smaller than the count', () => {
    expect(ids(drawSection(bank(3), 5, new Map()))).toEqual(['q0', 'q1', 'q2']);
  });

  it('gives different questions to different students', () => {
    const draws = new Set(Array.from({ length: 20 }, () => ids(drawSection(bank(15), 5, new Map())).join(',')));
    expect(draws.size).toBeGreaterThan(1);
  });

  it('prefers questions the student has never seen', () => {
    const pool = bank(15);
    const seen = new Map(pool.slice(0, 10).map((q, i) => [q.id, 1000 + i]));
    expect(ids(drawSection(pool, 5, seen))).toEqual(['q10', 'q11', 'q12', 'q13', 'q14']);
  });

  it('reuses the questions seen longest ago once unseen ones run out', () => {
    const pool = bank(6);
    // q0..q2 unseen, q3 seen long ago, q4 and q5 seen recently.
    const seen = new Map([['q3', 100], ['q4', 900], ['q5', 950]]);
    expect(ids(drawSection(pool, 4, seen))).toEqual(['q0', 'q1', 'q2', 'q3']);
  });

  it('keeps the bank share of reverse-worded statements (4 of 12 -> 2 of 6)', () => {
    const pool = bank(12, [0, 1, 2, 3]);
    for (let i = 0; i < 30; i++) {
      const drawn = drawSection(pool, 6, new Map());
      expect(drawn.filter((q) => q.reverse)).toHaveLength(2);
    }
  });

  it('still prefers unseen statements within each kind', () => {
    const pool = bank(12, [0, 1, 2, 3]);
    const seen = new Map([['q0', 10], ['q1', 20], ['q4', 10], ['q5', 20]]);
    const drawn = ids(drawSection(pool, 6, seen));
    expect(drawn).not.toContain('q0');
    expect(drawn).not.toContain('q1');
    expect(drawn).not.toContain('q4');
    expect(drawn).not.toContain('q5');
  });
});
