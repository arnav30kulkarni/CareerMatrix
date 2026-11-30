import { describe, expect, it } from 'vitest';
import { AI_REPORT_SYSTEM_PROMPT, aiReportSchema, buildAiReportPrompt, type AiReportInput } from '../src/domain/aiReport.js';

const input: AiReportInput = {
  studentClass: 10,
  overall: 62,
  personalityType: 'Ambivert',
  extroversion: 55,
  scores: [
    { label: 'Mathematics', score: 80 },
    { label: 'Science', score: 60 },
  ],
  stream: { label: 'Science (PCM)', reason: 'Strong maths.' },
  streamAffinity: { science: 70, commerce: 55, arts: 48, vocational: 40 },
  careers: [{ name: 'Data scientist', match: 74, why: 'Maths and logic.', courses: ['B.Sc Statistics'] }],
};

describe('AI report prompt', () => {
  it('includes the scores, stream and careers', () => {
    const p = buildAiReportPrompt(input);
    expect(p).toContain('- Mathematics: 80');
    expect(p).toContain('Science (PCM)');
    expect(p).toContain('1. Data scientist - 74% match.');
  });

  it('keeps the system prompt free of per-student data', () => {
    expect(AI_REPORT_SYSTEM_PROMPT).not.toMatch(/Class: \d/);
    expect(AI_REPORT_SYSTEM_PROMPT).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it('sends no personal details (no name, email or school)', () => {
    const p = buildAiReportPrompt(input);
    expect(p).not.toMatch(/@|school|name:/i);
  });
});

describe('AI report schema', () => {
  const sample = {
    headline: 'A logical thinker with room to grow.',
    summary: 'Para one.\n\nPara two.',
    personality: 'You balance people and quiet time.',
    strengths: [{ title: 'Maths', detail: 'Strong.' }],
    growthAreas: [{ title: 'Writing', detail: 'Lower.', tip: 'Read daily.' }],
    streamAdvice: 'Consider PCM.',
    careers: [{ name: 'Data scientist', whyItFits: 'Maths.', firstSteps: ['Learn Python'] }],
    roadmap: [{ period: 'This month', actions: ['Join a club'] }],
    encouragement: 'Keep going.',
  };

  it('accepts a well-formed report', () => {
    expect(aiReportSchema.safeParse(sample).success).toBe(true);
  });

  it('rejects a report missing a section', () => {
    const { roadmap: _r, ...rest } = sample;
    expect(aiReportSchema.safeParse(rest).success).toBe(false);
  });
});
