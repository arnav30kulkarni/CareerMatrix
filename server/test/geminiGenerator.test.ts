import { beforeEach, describe, expect, it, vi } from 'vitest';

// Env must be set before the service (and its env/prisma imports) load.
process.env.DATABASE_URL ??= 'postgresql://x:x@localhost:5432/x';
process.env.JWT_SECRET ??= 'test-secret-test-secret-test-secret-123';
process.env.GEMINI_API_KEY = 'test-key';
process.env.AI_MODEL = 'gemini-test-model';
process.env.AI_FALLBACK_MODELS = 'fallback-a,fallback-b';

// A plain fake (not vi.fn): this Vitest version reports errors thrown by vi.fn mocks
// as test failures even when the code under test catches them.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Req = any;
const calls: Req[] = [];
let reply: (req: Req) => Promise<unknown> = async () => ({});
const generateContent = {
  mockResolvedValue: (v: unknown) => { reply = async () => v; },
  fail: (e: Error) => { reply = async () => { throw e; }; },
  reset: () => { calls.length = 0; reply = async () => ({}); },
};
vi.mock('@google/genai', async (importOriginal) => {
  const real = await importOriginal<typeof import('@google/genai')>();
  return {
    ...real,
    GoogleGenAI: class {
      models = { generateContent: async (req: Req) => { calls.push(req); return reply(req); } };
    },
  };
});

const { ApiError, FinishReason } = await import('@google/genai');
const { geminiReportGenerator } = await import('../src/services/aiReport.js');

const input = {
  studentClass: 10,
  overall: 60,
  personalityType: 'Ambivert',
  extroversion: 50,
  scores: [{ label: 'Mathematics', score: 70 }],
  stream: { label: 'Commerce', reason: 'Business sense.' },
  streamAffinity: { science: 50, commerce: 70, arts: 40, vocational: 30 },
  careers: [{ name: 'Chartered accountant', match: 72, why: 'Numbers.', courses: ['CA Foundation'] }],
};

const report = {
  headline: 'h',
  summary: 's',
  personality: 'p',
  strengths: [{ title: 't', detail: 'd' }],
  growthAreas: [{ title: 't', detail: 'd', tip: 'x' }],
  streamAdvice: 'a',
  careers: [{ name: 'Chartered accountant', whyItFits: 'w', firstSteps: ['f'] }],
  roadmap: [{ period: 'This month', actions: ['a'] }],
  encouragement: 'e',
};

const ok = (body: unknown, finishReason: string = FinishReason.STOP) => ({
  text: typeof body === 'string' ? body : JSON.stringify(body),
  candidates: [{ finishReason }],
  modelVersion: 'gemini-test-model-001',
});

beforeEach(() => generateContent.reset());

/** Runs the generator and returns the error it throws (code + status), or 'no error'. */
async function errorOf(): Promise<unknown> {
  try {
    await geminiReportGenerator(input);
    return 'no error';
  } catch (e) {
    const err = e as { code?: string; status?: number };
    return { code: err.code, status: err.status };
  }
}

describe('geminiReportGenerator', () => {
  it('sends the system prompt, a JSON schema and the configured model', async () => {
    generateContent.mockResolvedValue(ok(report));
    const out = await geminiReportGenerator(input);
    expect(out.report.headline).toBe('h');
    expect(out.model).toBe('gemini-test-model-001');

    const req = calls[0];
    expect(req.model).toBe('gemini-test-model');
    expect(req.config.responseMimeType).toBe('application/json');
    expect(req.config.systemInstruction).toMatch(/career counsellor/);
    expect(req.config.responseJsonSchema).not.toHaveProperty('$schema');
    expect(req.config.responseJsonSchema.required).toContain('roadmap');
    expect(req.contents).toContain('Mathematics: 70');
  });

  it('maps a cut-off answer to AI_INCOMPLETE', async () => {
    generateContent.mockResolvedValue(ok(report, FinishReason.MAX_TOKENS));
    await expect(geminiReportGenerator(input)).rejects.toMatchObject({ code: 'AI_INCOMPLETE' });
  });

  it('maps a safety stop or blocked prompt to AI_REFUSED', async () => {
    generateContent.mockResolvedValue(ok(report, FinishReason.SAFETY));
    await expect(geminiReportGenerator(input)).rejects.toMatchObject({ code: 'AI_REFUSED' });
    generateContent.mockResolvedValue({ promptFeedback: { blockReason: 'SAFETY' }, candidates: [] });
    await expect(geminiReportGenerator(input)).rejects.toMatchObject({ code: 'AI_REFUSED' });
  });

  it('rejects invalid JSON and wrong shapes as AI_BAD_OUTPUT', async () => {
    generateContent.mockResolvedValue(ok('not json'));
    await expect(geminiReportGenerator(input)).rejects.toMatchObject({ code: 'AI_BAD_OUTPUT' });
    generateContent.mockResolvedValue(ok({ headline: 'only this' }));
    await expect(geminiReportGenerator(input)).rejects.toMatchObject({ code: 'AI_BAD_OUTPUT' });
  });

  it('maps a used-up free-tier quota (429) to AI_BUSY', async () => {
    generateContent.fail(new ApiError({ message: 'quota', status: 429 }));
    expect(await errorOf()).toEqual({ code: 'AI_BUSY', status: 503 });
  });

  it('retries an overloaded main model, then falls back to the next model', async () => {
    reply = async (req) => {
      if (req.model === 'gemini-test-model') throw new ApiError({ message: 'high demand', status: 503 });
      return { text: JSON.stringify(report), candidates: [{ finishReason: FinishReason.STOP }], modelVersion: req.model };
    };
    const out = await geminiReportGenerator(input);
    expect(calls.map((c) => c.model)).toEqual(['gemini-test-model', 'gemini-test-model', 'fallback-a']);
    expect(out.model).toBe('fallback-a');
  });

  it('moves to the next model when one is out of quota (429)', async () => {
    reply = async (req) => {
      if (req.model !== 'fallback-b') throw new ApiError({ message: 'quota', status: 429 });
      return { text: JSON.stringify(report), candidates: [{ finishReason: FinishReason.STOP }], modelVersion: req.model };
    };
    expect((await geminiReportGenerator(input)).model).toBe('fallback-b');
    expect(calls.map((c) => c.model)).toEqual(['gemini-test-model', 'fallback-a', 'fallback-b']);
  });

  it('says the service is busy when every model is overloaded', async () => {
    generateContent.fail(new ApiError({ message: 'high demand', status: 503 }));
    expect(await errorOf()).toEqual({ code: 'AI_BUSY', status: 503 });
    expect(calls).toHaveLength(4); // main twice + two fallbacks
  });

  it('does not try other models after a safety refusal', async () => {
    generateContent.mockResolvedValue(ok(report, FinishReason.SAFETY));
    expect(await errorOf()).toEqual({ code: 'AI_REFUSED', status: 502 });
    expect(calls).toHaveLength(1);
  });

  it('maps a rejected key to AI_DISABLED', async () => {
    generateContent.fail(new ApiError({ message: 'bad key', status: 403 }));
    expect(await errorOf()).toEqual({ code: 'AI_DISABLED', status: 503 });
  });
});
