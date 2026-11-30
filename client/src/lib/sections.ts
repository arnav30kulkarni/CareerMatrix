import type { IconName } from '../components/Icon';

export type Group = 'analytical' | 'people' | 'self';

/** The ten sections as shown on the landing page (the API sends the same list per attempt). */
export const SYLLABUS: { slug: IconName; label: string; group: Group }[] = [
  { slug: 'math', label: 'Mathematics', group: 'analytical' },
  { slug: 'science', label: 'Science', group: 'analytical' },
  { slug: 'language', label: 'Language', group: 'people' },
  { slug: 'commerce', label: 'Commerce', group: 'people' },
  { slug: 'creativity', label: 'Creativity', group: 'self' },
  { slug: 'personality', label: 'Personality', group: 'self' },
  { slug: 'leadership', label: 'Leadership', group: 'people' },
  { slug: 'eq', label: 'Emotional IQ', group: 'self' },
  { slug: 'technical', label: 'Technical', group: 'analytical' },
  { slug: 'interest', label: 'Interests', group: 'self' },
];

export const GROUP_LABEL: Record<Group, string> = {
  analytical: 'Analytical',
  people: 'People',
  self: 'Self',
};

/** Section accents come from three validated group hues, not one hue per section. */
export const groupColor = (group: string) => `var(--g-${group})`;

export function formatDate(iso: string | null | undefined, withTime = false): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  });
}

/** What each score dimension measures, for meter tooltips. */
export const DIMENSION_HELP: Record<string, string> = {
  math: 'Correct answers in the maths section',
  science: 'Correct answers in the science section',
  communication: 'Correct answers in the language section',
  business: 'Correct answers in the commerce section',
  creativity: 'How strongly you agreed with the creativity statements',
  leadership: 'How strongly you agreed with the leadership statements',
  emotionalIntelligence: 'How strongly you agreed with the emotional intelligence statements',
  technical: 'How strongly you agreed with the technical interest statements',
  social: 'A mix of your extroversion, communication and leadership',
  logical: '70% maths and 30% science',
};
