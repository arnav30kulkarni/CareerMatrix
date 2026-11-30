import type { Category } from '../generated/prisma/enums.js';
import { isDimension } from './categories.js';
import type { AptitudeTally, LikertAnswer, ScoringInput } from './scoring.js';

/** The slice of an attempt item needed to score it. */
export interface ScoredItem {
  category: Category;
  selectedOptionIds: string[];
  likertValue: number | null;
  question: {
    reverse: boolean;
    options: { id: string; isCorrect: boolean; tags: string[] }[];
  };
}

/** Turns stored answers into the numbers the scoring engine needs. */
export function buildScoringInput(items: ScoredItem[]): ScoringInput {
  const inCategory = (c: Category) => items.filter((i) => i.category === c);

  const tally = (c: Category): AptitudeTally => {
    const qs = inCategory(c);
    const correct = qs.filter((i) => {
      const chosen = i.selectedOptionIds[0];
      return chosen !== undefined && i.question.options.some((o) => o.id === chosen && o.isCorrect);
    }).length;
    return { correct, total: qs.length };
  };

  const likert = (c: Category): LikertAnswer[] =>
    inCategory(c).map((i) => {
      if (i.likertValue === null) throw new Error(`Unanswered ${c} question reached scoring`);
      return { value: i.likertValue, reverse: i.question.reverse };
    });

  const interestTags = inCategory('INTEREST').flatMap((i) =>
    i.selectedOptionIds.map((id) => (i.question.options.find((o) => o.id === id)?.tags ?? []).filter(isDimension)),
  );

  return {
    aptitude: { MATH: tally('MATH'), SCIENCE: tally('SCIENCE'), LANGUAGE: tally('LANGUAGE'), COMMERCE: tally('COMMERCE') },
    likert: {
      CREATIVITY: likert('CREATIVITY'),
      PERSONALITY: likert('PERSONALITY'),
      LEADERSHIP: likert('LEADERSHIP'),
      EQ: likert('EQ'),
      TECHNICAL: likert('TECHNICAL'),
    },
    interestTags,
  };
}
