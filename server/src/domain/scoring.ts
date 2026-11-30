/**
 * Pure scoring functions, ported from the original single-page app.
 * No database access here, so this file is easy to unit test.
 */
import { DIM_LABELS, DIM_TO_SUBJECT, DIMENSIONS, type Dimension } from './categories.js';

export type Dims = Record<Dimension, number>;

export interface AptitudeTally {
  correct: number;
  total: number;
}

export interface ScoringInput {
  aptitude: {
    MATH: AptitudeTally;
    SCIENCE: AptitudeTally;
    LANGUAGE: AptitudeTally;
    COMMERCE: AptitudeTally;
  };
  /** Raw 1-5 answers per likert section, with the question's reverse flag. */
  likert: {
    CREATIVITY: LikertAnswer[];
    PERSONALITY: LikertAnswer[];
    LEADERSHIP: LikertAnswer[];
    EQ: LikertAnswer[];
    TECHNICAL: LikertAnswer[];
  };
  /** Tags of every interest option the student selected. */
  interestTags: Dimension[][];
}

export interface LikertAnswer {
  value: number;
  reverse: boolean;
}

export type PersonalityType = 'Introvert' | 'Ambivert' | 'Extrovert';

export interface CoreScores {
  dims: Dims;
  overall: number;
  extroversion: number;
  personalityType: PersonalityType;
}

const INTEREST_BOOST = 6;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function aptitudePct({ correct, total }: AptitudeTally): number {
  if (total <= 0) throw new Error('Aptitude section has no questions');
  return (correct / total) * 100;
}

export function likertPct(answers: LikertAnswer[]): number {
  if (answers.length === 0) throw new Error('Likert section has no answers');
  const sum = answers.reduce((acc, a) => acc + (a.reverse ? 6 - a.value : a.value), 0);
  const avg = sum / answers.length; // 1..5
  return ((avg - 1) / 4) * 100;
}

export function computeScores(input: ScoringInput): CoreScores {
  const math = aptitudePct(input.aptitude.MATH);
  const science = aptitudePct(input.aptitude.SCIENCE);
  const communication = aptitudePct(input.aptitude.LANGUAGE);
  const business = aptitudePct(input.aptitude.COMMERCE);
  const creativity = likertPct(input.likert.CREATIVITY);
  const leadership = likertPct(input.likert.LEADERSHIP);
  const emotionalIntelligence = likertPct(input.likert.EQ);
  const technical = likertPct(input.likert.TECHNICAL);
  const extroversion = likertPct(input.likert.PERSONALITY);

  const dims: Dims = {
    math,
    science,
    communication,
    business,
    creativity,
    leadership,
    emotionalIntelligence,
    technical,
    social: (extroversion + communication + leadership) / 3,
    logical: math * 0.7 + science * 0.3,
  };

  for (const tags of input.interestTags) {
    for (const dim of tags) dims[dim] = clamp(dims[dim] + INTEREST_BOOST, 0, 100);
  }

  for (const k of DIMENSIONS) dims[k] = clamp(Math.round(dims[k]), 0, 100);

  const overall = Math.round(DIMENSIONS.reduce((a, k) => a + dims[k], 0) / DIMENSIONS.length);

  let personalityType: PersonalityType = 'Ambivert';
  if (extroversion < 40) personalityType = 'Introvert';
  else if (extroversion > 60) personalityType = 'Extrovert';

  return { dims, overall, extroversion: Math.round(extroversion), personalityType };
}

export interface StreamAffinity {
  science: number;
  commerce: number;
  arts: number;
  vocational: number;
}

export interface StreamPick {
  key: keyof StreamAffinity;
  label: string;
  value: number;
  reason: string;
}

export function streamAffinity(d: Dims): StreamAffinity {
  return {
    science: Math.round((d.math + d.science) / 2),
    commerce: Math.round((d.business + d.math) / 2),
    arts: Math.round((d.communication + d.creativity + d.social) / 3),
    vocational: Math.round(d.technical),
  };
}

export function bestStream(d: Dims): StreamPick {
  const a = streamAffinity(d);
  const mathLed = d.math >= d.science;
  const options: StreamPick[] = [
    {
      key: 'science',
      label: mathLed ? 'Science (PCM)' : 'Science (PCB)',
      value: a.science,
      reason: mathLed
        ? 'Your strong maths and analytical scores point toward Physics, Chemistry and Maths.'
        : 'Your strong science aptitude points toward Physics, Chemistry and Biology.',
    },
    { key: 'commerce', label: 'Commerce', value: a.commerce,
      reason: 'Your business sense combined with numerical aptitude fits commerce well.' },
    { key: 'arts', label: 'Arts / Humanities', value: a.arts,
      reason: 'Your communication, creativity and social scores suit arts and humanities.' },
    { key: 'vocational', label: 'Vocational / Diploma', value: a.vocational,
      reason: 'Your hands-on technical interest suits applied, skill-based learning paths.' },
  ];
  // Stable sort keeps the listed order on ties, matching the original behaviour.
  return [...options].sort((x, y) => y.value - x.value)[0]!;
}

export interface CareerDefinition {
  slug: string;
  name: string;
  weights: Partial<Record<Dimension, number>>;
  skills: string[];
  courses: string[];
  futureScope: string;
  salary: string;
  growth: string;
}

export interface RankedCareer extends CareerDefinition {
  match: number;
  topSubject: string;
  why: string;
}

export function rankCareers(d: Dims, careers: CareerDefinition[]): RankedCareer[] {
  return careers
    .map((c) => {
      let wSum = 0;
      let score = 0;
      const contributions: { dim: Dimension; contrib: number }[] = [];
      for (const dim of DIMENSIONS) {
        const w = c.weights[dim] ?? 0;
        if (w === 0) continue;
        wSum += w;
        score += w * d[dim];
        contributions.push({ dim, contrib: w * d[dim] });
      }
      contributions.sort((a, b) => b.contrib - a.contrib);
      const [first, second] = contributions;
      const match = wSum > 0 ? Math.round(score / wSum) : 0;
      const why = first && second
        ? `Your strengths in ${DIM_LABELS[first.dim]} and ${DIM_LABELS[second.dim]} align closely with what this career draws on.`
        : 'This career draws on a broad mix of your strengths.';
      return { ...c, match, topSubject: first ? DIM_TO_SUBJECT[first.dim] : 'interest', why };
    })
    .sort((a, b) => b.match - a.match);
}
