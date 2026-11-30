/**
 * The AI career report: its output schema and the prompt. Pure (no API
 * calls), so the prompt can be tested and reviewed on its own.
 */
import { z } from 'zod';

export const aiReportSchema = z.object({
  headline: z.string().describe('One encouraging sentence (max ~15 words) that captures this student.'),
  summary: z.string().describe('Two short paragraphs, separated by a blank line, describing the overall profile.'),
  personality: z.string().describe('2-3 sentences on how their personality type shows up in study and work.'),
  strengths: z
    .array(z.object({ title: z.string(), detail: z.string() }))
    .describe('Exactly 3 strengths, strongest first, each tied to their scores.'),
  growthAreas: z
    .array(z.object({ title: z.string(), detail: z.string(), tip: z.string() }))
    .describe('Exactly 3 growth areas, each with one concrete, doable tip.'),
  streamAdvice: z.string().describe('3-4 sentences on the recommended stream and what to consider before choosing it.'),
  careers: z
    .array(
      z.object({
        name: z.string().describe('Career name exactly as given in the input.'),
        whyItFits: z.string(),
        firstSteps: z.array(z.string()).describe('2-3 concrete actions a school student can take now.'),
      }),
    )
    .describe('Advice for the top 3 careers from the input, in the same order.'),
  roadmap: z
    .array(z.object({ period: z.string(), actions: z.array(z.string()) }))
    .describe('Exactly 3 periods: "This month", "Next 6 months", "Before Class 12 boards" (or "Next year" for Class 12).'),
  encouragement: z.string().describe('A warm closing note of 2 sentences.'),
});

export type AiReport = z.infer<typeof aiReportSchema>;

/** The scored data the report is written from. */
export interface AiReportInput {
  studentClass: number | null;
  overall: number;
  personalityType: string;
  extroversion: number;
  scores: { label: string; score: number }[];
  stream: { label: string; reason: string };
  streamAffinity: Record<string, number>;
  careers: { name: string; match: number; why: string; courses: string[] }[];
}

/**
 * Kept identical across requests (no names, dates or ids). Student data goes
 * in the user message, and contains no personal details: free-tier AI
 * providers may use prompts to improve their products.
 */
export const AI_REPORT_SYSTEM_PROMPT = `You are an experienced career counsellor for Indian school students in Classes 10 to 12. You write a personalised report from a student's career assessment results.

The assessment scored ten dimensions from 0 to 100. Aptitude dimensions (Mathematics, Science, Communication, Business) come from right/wrong questions; Creativity, Leadership, Emotional intelligence and Technical come from self-rated statements; Social and Logical reasoning are combinations of the others. Treat scores as signals from one short test, not verdicts.

How to write:
- Speak directly to the student ("you"), warmly and plainly, at a level a 15-17 year old understands. No jargon.
- Ground every claim in the scores you are given. Do not invent scores, statistics, salaries, rankings or facts about the student.
- Be honest about low scores, framed as things they can build, never as limits.
- Only name entrance exams or courses that are standard for that career in India (for example JEE, NEET, CLAT, CUET, NATA, CA Foundation), and only when relevant.
- Keep it practical: every action should be something a school student can actually do.
- Do not use markdown, headings or emoji inside the text fields.`;

export function buildAiReportPrompt(input: AiReportInput): string {
  const lines = [
    `Class: ${input.studentClass ?? 'not given'}`,
    `Overall score: ${input.overall}/100`,
    `Personality type: ${input.personalityType} (extroversion ${input.extroversion}/100)`,
    '',
    'Dimension scores:',
    ...input.scores.map((s) => `- ${s.label}: ${s.score}`),
    '',
    `Recommended stream: ${input.stream.label} (${input.stream.reason})`,
    `Stream affinity: ${Object.entries(input.streamAffinity)
      .map(([k, v]) => `${k} ${v}`)
      .join(', ')}`,
    '',
    'Top career matches (best first):',
    ...input.careers.map(
      (c, i) => `${i + 1}. ${c.name} - ${c.match}% match. ${c.why} Typical courses: ${c.courses.join('; ')}.`,
    ),
    '',
    'Write the report for this student.',
  ];
  return lines.join('\n');
}
