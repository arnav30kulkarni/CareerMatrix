/**
 * Validates a student's answers for one section against the questions
 * that attempt was given. Every question is mandatory.
 */
import { z } from 'zod';
import { LIKERT_MAX, LIKERT_MIN, type SectionKind } from './categories.js';

export const sectionAnswersSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.uuid(),
        optionIds: z.array(z.uuid()).max(12).optional(),
        value: z.int().optional(),
      }),
    )
    .min(1)
    .max(30),
});
export type SectionAnswersInput = z.infer<typeof sectionAnswersSchema>;

export interface SectionItem {
  questionId: string;
  /** Option ids this attempt shows for the question (empty for likert). */
  optionIds: string[];
}

export type NormalizedAnswer =
  | { questionId: string; kind: 'APTITUDE'; optionIds: [string] }
  | { questionId: string; kind: 'MULTISELECT'; optionIds: string[] }
  | { questionId: string; kind: 'LIKERT'; value: number };

export interface AnswerProblem {
  questionId: string;
  reason: 'MISSING' | 'DUPLICATE' | 'UNKNOWN_QUESTION' | 'INVALID_OPTION' | 'WRONG_SHAPE';
  message: string;
}

export type ValidationOutcome =
  | { ok: true; answers: NormalizedAnswer[] }
  | { ok: false; problems: AnswerProblem[] };

export function validateSectionAnswers(
  kind: SectionKind,
  items: SectionItem[],
  submitted: SectionAnswersInput['answers'],
): ValidationOutcome {
  const problems: AnswerProblem[] = [];
  const byId = new Map(items.map((i) => [i.questionId, i]));
  const seen = new Set<string>();
  const answers: NormalizedAnswer[] = [];

  for (const a of submitted) {
    const item = byId.get(a.questionId);
    if (!item) {
      problems.push({ questionId: a.questionId, reason: 'UNKNOWN_QUESTION', message: 'This question is not part of this section.' });
      continue;
    }
    if (seen.has(a.questionId)) {
      problems.push({ questionId: a.questionId, reason: 'DUPLICATE', message: 'Question answered more than once.' });
      continue;
    }
    seen.add(a.questionId);

    if (kind === 'LIKERT') {
      if (a.value === undefined || a.optionIds !== undefined) {
        problems.push({ questionId: a.questionId, reason: 'WRONG_SHAPE', message: 'Pick one point on the agree/disagree scale.' });
      } else if (a.value < LIKERT_MIN || a.value > LIKERT_MAX) {
        problems.push({ questionId: a.questionId, reason: 'WRONG_SHAPE', message: `Value must be ${LIKERT_MIN}-${LIKERT_MAX}.` });
      } else {
        answers.push({ questionId: a.questionId, kind, value: a.value });
      }
      continue;
    }

    const ids = a.optionIds;
    if (!ids || a.value !== undefined) {
      problems.push({ questionId: a.questionId, reason: 'WRONG_SHAPE', message: 'Choose from the given options.' });
      continue;
    }
    const valid = new Set(item.optionIds);
    const unique = [...new Set(ids)];
    if (unique.length !== ids.length || unique.some((id) => !valid.has(id))) {
      problems.push({ questionId: a.questionId, reason: 'INVALID_OPTION', message: 'One of the chosen options does not belong to this question.' });
      continue;
    }

    if (kind === 'APTITUDE') {
      const [only] = unique;
      if (unique.length !== 1 || only === undefined) {
        problems.push({ questionId: a.questionId, reason: 'WRONG_SHAPE', message: 'Choose exactly one answer.' });
      } else {
        answers.push({ questionId: a.questionId, kind, optionIds: [only] });
      }
    } else {
      if (unique.length === 0) {
        problems.push({ questionId: a.questionId, reason: 'MISSING', message: 'Select at least one option.' });
      } else {
        answers.push({ questionId: a.questionId, kind, optionIds: unique });
      }
    }
  }

  for (const item of items) {
    if (!seen.has(item.questionId)) {
      problems.push({ questionId: item.questionId, reason: 'MISSING', message: 'This question needs an answer.' });
    }
  }

  return problems.length > 0 ? { ok: false, problems } : { ok: true, answers };
}
