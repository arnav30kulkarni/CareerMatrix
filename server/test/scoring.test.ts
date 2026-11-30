import { describe, expect, it } from 'vitest';
import { careers } from '../prisma/data/careers.js';
import { bestStream, computeScores, likertPct, rankCareers, type ScoringInput } from '../src/domain/scoring.js';

const likert = (values: number[], reverse: boolean[] = []) => values.map((value, i) => ({ value, reverse: reverse[i] ?? false }));

function input(overrides: Partial<ScoringInput> = {}): ScoringInput {
  return {
    aptitude: {
      MATH: { correct: 5, total: 5 },
      SCIENCE: { correct: 3, total: 5 },
      LANGUAGE: { correct: 4, total: 5 },
      COMMERCE: { correct: 2, total: 5 },
    },
    likert: {
      CREATIVITY: likert([3, 3, 3, 3, 3]),
      PERSONALITY: likert([5, 5, 1, 5, 1, 5], [false, false, true, false, true, false]),
      LEADERSHIP: likert([4, 4, 4, 4, 4]),
      EQ: likert([2, 2, 2, 2, 2]),
      TECHNICAL: likert([5, 5, 5, 5, 5]),
    },
    interestTags: [],
    ...overrides,
  };
}

describe('likertPct', () => {
  it('maps 1..5 onto 0..100', () => {
    expect(likertPct(likert([1, 1]))).toBe(0);
    expect(likertPct(likert([3, 3]))).toBe(50);
    expect(likertPct(likert([5, 5]))).toBe(100);
  });

  it('flips reverse-scored statements', () => {
    expect(likertPct(likert([1], [true]))).toBe(100);
    expect(likertPct(likert([5], [true]))).toBe(0);
  });
});

describe('computeScores', () => {
  it('reproduces the prototype formulas', () => {
    const { dims, extroversion, personalityType, overall } = computeScores(input());
    expect(dims.math).toBe(100);
    expect(dims.science).toBe(60);
    expect(dims.communication).toBe(80);
    expect(dims.business).toBe(40);
    expect(dims.creativity).toBe(50);
    expect(dims.leadership).toBe(75);
    expect(dims.emotionalIntelligence).toBe(25);
    expect(dims.technical).toBe(100);
    // Reverse items answered 1 count as 5, so extroversion is maxed.
    expect(extroversion).toBe(100);
    expect(personalityType).toBe('Extrovert');
    expect(dims.social).toBe(Math.round((100 + 80 + 75) / 3));
    expect(dims.logical).toBe(Math.round(100 * 0.7 + 60 * 0.3));
    expect(overall).toBe(Math.round(Object.values(dims).reduce((a, b) => a + b, 0) / 10));
  });

  it('boosts tagged dimensions by 6 per selected interest, capped at 100', () => {
    const base = computeScores(input()).dims;
    const boosted = computeScores(input({ interestTags: [['creativity'], ['creativity', 'math']] })).dims;
    expect(boosted.creativity).toBe(base.creativity + 12);
    expect(boosted.math).toBe(100);
  });

  it('classifies introverts and ambiverts', () => {
    const intro = computeScores(input({ likert: { ...input().likert, PERSONALITY: likert([1, 1, 1, 1, 1, 1]) } }));
    expect(intro.personalityType).toBe('Introvert');
    const amb = computeScores(input({ likert: { ...input().likert, PERSONALITY: likert([3, 3, 3, 3, 3, 3]) } }));
    expect(amb.personalityType).toBe('Ambivert');
  });
});

describe('bestStream', () => {
  const lowTech = () => ({ ...input().likert, TECHNICAL: likert([2, 2, 2, 2, 2]) });

  it('picks PCM when maths leads science', () => {
    const { dims } = computeScores(input({ likert: lowTech() }));
    expect(bestStream(dims).label).toBe('Science (PCM)');
  });

  it('picks PCB when science leads maths', () => {
    const { dims } = computeScores(
      input({
        likert: lowTech(),
        aptitude: { ...input().aptitude, MATH: { correct: 3, total: 5 }, SCIENCE: { correct: 5, total: 5 } },
      }),
    );
    expect(bestStream(dims).label).toBe('Science (PCB)');
  });

  it('picks vocational when technical interest dominates', () => {
    const { dims } = computeScores(input());
    expect(bestStream(dims).key).toBe('vocational');
  });
});

describe('rankCareers', () => {
  it('ranks careers by weighted match, best first', () => {
    const { dims } = computeScores(input());
    const ranked = rankCareers(dims, careers);
    expect(ranked).toHaveLength(careers.length);
    for (let i = 1; i < ranked.length; i++) expect(ranked[i - 1]!.match).toBeGreaterThanOrEqual(ranked[i]!.match);
    expect(ranked[0]!.why).toMatch(/^Your strengths in /);
  });
});
