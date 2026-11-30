/**
 * Shape and rules for a question set. Used by the seed script and the
 * admin "create question set" endpoint, so both enforce the same rules.
 */
import { z } from 'zod';
import { CATEGORY_ORDER, DIMENSIONS } from './categories.js';

const text = z.string().trim().min(1).max(500);

const aptitudeQuestion = z
  .object({
    text,
    options: z.array(text).min(2).max(6),
    /** Index into `options` of the single correct answer. */
    correct: z.int().min(0),
  })
  .refine((q) => q.correct < q.options.length, { message: 'correct must point at one of the options', path: ['correct'] })
  .refine((q) => new Set(q.options.map((o) => o.toLowerCase())).size === q.options.length, {
    message: 'options must be distinct',
    path: ['options'],
  });

const likertQuestion = z.object({
  text,
  reverse: z.boolean().default(false),
});

const interestQuestion = z.object({
  text,
  options: z
    .array(z.object({ text, tags: z.array(z.enum(DIMENSIONS)).min(1).max(4) }))
    .min(2)
    .max(12),
});

const aptitudeSection = z.array(aptitudeQuestion).min(3).max(15);
const likertSection = z.array(likertQuestion).min(3).max(15);

export const questionSetSchema = z.object({
  code: z.string().trim().regex(/^[A-Z0-9_]{2,32}$/, 'code must be 2-32 chars of A-Z, 0-9 or _'),
  title: z.string().trim().min(1).max(120),
  sections: z.object({
    MATH: aptitudeSection,
    SCIENCE: aptitudeSection,
    LANGUAGE: aptitudeSection,
    COMMERCE: aptitudeSection,
    CREATIVITY: likertSection,
    PERSONALITY: likertSection,
    LEADERSHIP: likertSection,
    EQ: likertSection,
    TECHNICAL: likertSection,
    INTEREST: z.array(interestQuestion).length(1),
  }),
});

export type QuestionSetInput = z.input<typeof questionSetSchema>;
export type QuestionSetData = z.output<typeof questionSetSchema>;

// Compile-time check that every category has a section rule.
type _AllCategoriesCovered = (typeof CATEGORY_ORDER)[number]['category'] extends keyof QuestionSetData['sections']
  ? true
  : never;
const _check: _AllCategoriesCovered = true;
void _check;
