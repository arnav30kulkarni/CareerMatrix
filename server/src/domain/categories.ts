import type { Category } from '../generated/prisma/enums.js';

export type SectionKind = 'APTITUDE' | 'LIKERT' | 'MULTISELECT';

export interface CategoryMeta {
  category: Category;
  /** Short id the frontend uses for colours and icons (matches the original CSS vars). */
  slug: string;
  label: string;
  group: 'analytical' | 'people' | 'self';
  kind: SectionKind;
  instruction: string;
  /** How many questions each attempt draws from the bank for this section. */
  drawCount: number;
}

/** Sections in the order students take them. Index in this array = section index in the API. */
export const CATEGORY_ORDER: readonly CategoryMeta[] = [
  { category: 'MATH', slug: 'math', label: 'Mathematics aptitude', group: 'analytical', kind: 'APTITUDE', drawCount: 5,
    instruction: 'Work through these at a comfortable pace and pick the answer you think is correct.' },
  { category: 'SCIENCE', slug: 'science', label: 'Science aptitude', group: 'analytical', kind: 'APTITUDE', drawCount: 5,
    instruction: 'Quick checks across physics, chemistry and biology.' },
  { category: 'LANGUAGE', slug: 'language', label: 'Language & communication', group: 'people', kind: 'APTITUDE', drawCount: 5,
    instruction: 'Grammar, vocabulary and everyday communication.' },
  { category: 'COMMERCE', slug: 'commerce', label: 'Commerce & business', group: 'people', kind: 'APTITUDE', drawCount: 5,
    instruction: 'Basic ideas about money, markets and enterprise.' },
  { category: 'CREATIVITY', slug: 'creativity', label: 'Creativity', group: 'self', kind: 'LIKERT', drawCount: 5,
    instruction: 'How much do you agree with each statement?' },
  { category: 'PERSONALITY', slug: 'personality', label: 'Personality', group: 'self', kind: 'LIKERT', drawCount: 6,
    instruction: 'There are no right answers here. Just be honest about what feels true.' },
  { category: 'LEADERSHIP', slug: 'leadership', label: 'Leadership', group: 'people', kind: 'LIKERT', drawCount: 5,
    instruction: 'How much do you agree with each statement?' },
  { category: 'EQ', slug: 'eq', label: 'Emotional intelligence', group: 'self', kind: 'LIKERT', drawCount: 5,
    instruction: 'How much do you agree with each statement?' },
  { category: 'TECHNICAL', slug: 'technical', label: 'Technical interest', group: 'analytical', kind: 'LIKERT', drawCount: 5,
    instruction: 'How much do you agree with each statement?' },
  { category: 'INTEREST', slug: 'interest', label: 'Career interest', group: 'self', kind: 'MULTISELECT', drawCount: 1,
    instruction: 'Select all the activities you genuinely enjoy. Pick at least one.' },
] as const;

export const SECTION_COUNT = CATEGORY_ORDER.length;

const META_BY_CATEGORY = new Map(CATEGORY_ORDER.map((m) => [m.category, m]));

export function metaFor(category: Category): CategoryMeta {
  const meta = META_BY_CATEGORY.get(category);
  if (!meta) throw new Error(`Unknown category ${category}`);
  return meta;
}

export const LIKERT_LABELS = ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'] as const;
export const LIKERT_MIN = 1;
export const LIKERT_MAX = 5;

/** The ten score dimensions shown on the dashboard. */
export const DIMENSIONS = [
  'math', 'science', 'communication', 'business', 'creativity',
  'leadership', 'emotionalIntelligence', 'technical', 'social', 'logical',
] as const;
export type Dimension = (typeof DIMENSIONS)[number];

export const DIM_LABELS: Record<Dimension, string> = {
  math: 'Mathematics',
  science: 'Science',
  communication: 'Communication',
  business: 'Business',
  creativity: 'Creativity',
  leadership: 'Leadership',
  emotionalIntelligence: 'Emotional intelligence',
  technical: 'Technical',
  social: 'Social',
  logical: 'Logical reasoning',
};

/** Which section colour a dimension borrows on the dashboard. */
export const DIM_TO_SUBJECT: Record<Dimension, string> = {
  math: 'math', science: 'science', communication: 'language', business: 'commerce',
  creativity: 'creativity', leadership: 'leadership', emotionalIntelligence: 'eq',
  technical: 'technical', social: 'personality', logical: 'interest',
};

export function isDimension(value: string): value is Dimension {
  return (DIMENSIONS as readonly string[]).includes(value);
}
