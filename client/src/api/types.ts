/** Shapes returned by the Career Matrix API (see server/src/services). */

export type Role = 'STUDENT' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt: string;
  profile: { studentClass: number; age: number | null; gender: string | null; school: string | null } | null;
}

export type SectionKind = 'APTITUDE' | 'LIKERT' | 'MULTISELECT';

export interface Answer {
  optionIds?: string[];
  value?: number | null;
}

export interface AttemptQuestion {
  id: string;
  text: string;
  options: { id: string; text: string }[];
  answer: Answer | null;
}

export interface AttemptSection {
  index: number;
  category: string;
  slug: string;
  label: string;
  group: string;
  kind: SectionKind;
  instruction: string;
  locked: boolean;
  complete: boolean;
  questionCount: number;
  questions: AttemptQuestion[];
}

export interface Attempt {
  id: string;
  status: 'IN_PROGRESS' | 'SUBMITTED';
  /** Only set on attempts made before questions were drawn from the whole bank. */
  setCode: string | null;
  startedAt: string;
  submittedAt: string | null;
  sectionsCompleted: number;
  sectionCount: number;
  likertScale: string[];
  sections: AttemptSection[];
}

export interface SectionProgress {
  sectionsCompleted: number;
  sectionCount: number;
  nextSection: number | null;
  readyToSubmit: boolean;
}

export interface DimensionScore {
  key: string;
  label: string;
  subject: string;
  score: number;
}

export interface StreamPick {
  key: 'science' | 'commerce' | 'arts' | 'vocational';
  label: string;
  value: number;
  reason: string;
}

export interface RankedCareer {
  slug: string;
  name: string;
  match: number;
  topSubject: string;
  why: string;
  skills: string[];
  courses: string[];
  futureScope: string;
  salary: string;
  growth: string;
}

export interface Result {
  attemptId: string;
  submittedAt: string;
  setCode: string | null;
  student: { name: string; studentClass: number | null; age: number | null; gender: string | null; school: string | null };
  overall: number;
  personalityType: string;
  extroversion: number;
  scores: DimensionScore[];
  strengths: DimensionScore[];
  growthAreas: DimensionScore[];
  stream: StreamPick;
  streamAffinity: { science: number; commerce: number; arts: number; vocational: number };
  careers: RankedCareer[];
}

export interface ResultSummary {
  attemptId: string;
  submittedAt: string;
  overall: number | null;
  stream: string | null;
  topCareer: string | null;
}

export interface AiReport {
  headline: string;
  summary: string;
  personality: string;
  strengths: { title: string; detail: string }[];
  growthAreas: { title: string; detail: string; tip: string }[];
  streamAdvice: string;
  careers: { name: string; whyItFits: string; firstSteps: string[] }[];
  roadmap: { period: string; actions: string[] }[];
  encouragement: string;
}

export type AiReportState =
  | { status: 'disabled' }
  | { status: 'none' }
  | { status: 'ready'; report: AiReport; model: string | null; generatedAt: string | null };

export interface AnswerProblem {
  questionId: string;
  reason: string;
  message: string;
}
