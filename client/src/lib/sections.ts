import type { CSSProperties } from 'react';

/** The ten sections as shown on the landing page (the API sends the same list per attempt). */
export const SYLLABUS = [
  { slug: 'math', label: 'Mathematics aptitude' },
  { slug: 'science', label: 'Science aptitude' },
  { slug: 'language', label: 'Language & communication' },
  { slug: 'commerce', label: 'Commerce & business' },
  { slug: 'creativity', label: 'Creativity' },
  { slug: 'personality', label: 'Personality' },
  { slug: 'leadership', label: 'Leadership' },
  { slug: 'eq', label: 'Emotional intelligence' },
  { slug: 'technical', label: 'Technical interest' },
  { slug: 'interest', label: 'Career interest' },
] as const;

export function subjectColors(slug: string) {
  return { c: `var(--subj-${slug})`, bg: `var(--subj-${slug}-soft)`, ink: `var(--subj-${slug}-ink)` };
}

/** Section-specific "workbook page" texture, drawn in the section's accent colour. */
export function subjectPattern(slug: string): CSSProperties {
  const LC = 'color-mix(in srgb, var(--cat-accent) 55%, transparent)';
  const lines = (angle: number, w: number, gap: number) =>
    `repeating-linear-gradient(${angle}deg, ${LC} 0, ${LC} ${w}px, transparent ${w}px, transparent ${gap}px)`;
  const dots = (r: number) => `radial-gradient(${LC} ${r}px, transparent ${r + 0.2}px)`;
  const map: Record<string, CSSProperties> = {
    math: { backgroundImage: `${lines(0, 1, 26)}, ${lines(90, 1, 26)}` },
    science: { backgroundImage: dots(1.4), backgroundSize: '20px 20px' },
    language: { backgroundImage: lines(0, 1.2, 28) },
    commerce: { backgroundImage: lines(45, 1.2, 22) },
    creativity: { backgroundImage: `${dots(1.6)}, ${dots(1.2)}`, backgroundSize: '34px 34px, 24px 24px', backgroundPosition: '0 0, 12px 14px' },
    personality: { backgroundImage: lines(-45, 1.2, 30) },
    leadership: { backgroundImage: `${lines(60, 1.2, 26)}, ${lines(-60, 1.2, 26)}` },
    eq: { backgroundImage: dots(1.3), backgroundSize: '24px 24px' },
    technical: { backgroundImage: `${lines(0, 1, 34)}, ${lines(90, 1, 34)}` },
    interest: { backgroundImage: lines(115, 2, 18) },
  };
  return map[slug] ?? {};
}

export function formatDate(iso: string | null | undefined, withTime = false): string {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  });
}
