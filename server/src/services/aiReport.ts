import { ApiError as GeminiApiError, FinishReason, GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { env } from '../config/env.js';
import type { Prisma } from '../generated/prisma/client.js';
import {
  AI_REPORT_SYSTEM_PROMPT,
  aiReportSchema,
  buildAiReportPrompt,
  type AiReport,
  type AiReportInput,
} from '../domain/aiReport.js';
import type { AuthContext } from '../lib/auth.js';
import { AppError, notFound } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { getResultView } from './results.js';

export type AiReportState =
  | { status: 'disabled' }
  | { status: 'none' }
  | { status: 'ready'; report: AiReport; model: string | null; generatedAt: Date | null };

export const aiEnabled = () => env.geminiApiKey !== null;

let client: GoogleGenAI | null = null;
function getClient(): GoogleGenAI {
  if (!env.geminiApiKey) throw new AppError(503, 'AI_DISABLED', 'AI reports are not set up on this server.');
  client ??= new GoogleGenAI({ apiKey: env.geminiApiKey });
  return client;
}

/** JSON schema Gemini uses to constrain its output. `$schema` is dropped: Gemini doesn't need it. */
const { $schema: _drop, ...REPORT_JSON_SCHEMA } = z.toJSONSchema(aiReportSchema) as Record<string, unknown>;

/**
 * The SDK's ApiError (name 'ApiError' + numeric status). Matched by shape as
 * well as class, because the package ships separate builds that can each be
 * loaded, and `instanceof` fails across them.
 */
function asGeminiApiError(err: unknown): { status: number; message: string } | null {
  if (err instanceof GeminiApiError) return err;
  if (err instanceof Error && err.name === 'ApiError' && typeof (err as { status?: unknown }).status === 'number') {
    return err as Error & { status: number };
  }
  return null;
}

/** Writes a validated report. Injectable so the flow can be tested without the API. */
export type ReportGenerator = (input: AiReportInput) => Promise<{ report: AiReport; model: string }>;

/** One request to one model. API errors are thrown as-is; output problems as AppError. */
async function callModel(model: string, input: AiReportInput): Promise<{ report: AiReport; model: string }> {
  const response = await getClient().models.generateContent({
    model,
    contents: buildAiReportPrompt(input),
    config: {
      systemInstruction: AI_REPORT_SYSTEM_PROMPT,
      responseMimeType: 'application/json',
      responseJsonSchema: REPORT_JSON_SCHEMA,
      maxOutputTokens: 16000,
    },
  });

  if (response.promptFeedback?.blockReason) {
    throw new AppError(502, 'AI_REFUSED', 'The AI could not write this report. Please try again later.');
  }
  const finish = response.candidates?.[0]?.finishReason;
  if (finish === FinishReason.MAX_TOKENS) {
    throw new AppError(502, 'AI_INCOMPLETE', 'The AI report was cut off. Please try again.');
  }
  if (finish && finish !== FinishReason.STOP) {
    throw new AppError(502, 'AI_REFUSED', 'The AI could not write this report. Please try again later.');
  }

  let json: unknown;
  try {
    json = JSON.parse(response.text ?? '');
  } catch {
    throw new AppError(502, 'AI_BAD_OUTPUT', 'The AI returned an unexpected format. Please try again.');
  }
  const parsed = aiReportSchema.safeParse(json);
  if (!parsed.success) {
    throw new AppError(502, 'AI_BAD_OUTPUT', 'The AI returned an unexpected format. Please try again.');
  }
  return { report: parsed.data, model: response.modelVersion ?? model };
}

const RETRY_DELAY_MS = process.env.NODE_ENV === 'test' ? 0 : 1500;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Tries the main model (twice, since overload spikes are often brief), then
 * each fallback model once. Free-tier models are often overloaded (503) or
 * out of quota (429), and each model has its own quota, so moving on helps.
 */
export const geminiReportGenerator: ReportGenerator = async (input) => {
  getClient(); // fail fast with AI_DISABLED when there is no key
  let lastStatus: number | null = null;
  let sawOverload = false; // any 5xx: tell the student to retry soon, even if a later model 404s
  let lastAppError: AppError | null = null;

  for (const [i, model] of env.aiModels.entries()) {
    const tries = i === 0 ? 2 : 1;
    for (let t = 0; t < tries; t++) {
      try {
        return await callModel(model, input);
      } catch (err) {
        if (err instanceof AppError) {
          // The model answered but refused: another model won't help.
          if (err.code === 'AI_REFUSED') throw err;
          lastAppError = err; // cut off or bad format: try the next model
          break;
        }
        const apiErr = asGeminiApiError(err);
        if (!apiErr) throw err;
        if (apiErr.status === 401 || apiErr.status === 403) {
          console.error('AI report: Gemini rejected the key', apiErr.status, apiErr.message);
          throw new AppError(503, 'AI_DISABLED', 'AI reports are not set up correctly on this server.');
        }
        console.warn(
          `AI report: ${model} failed with ${apiErr.status}${i + 1 < env.aiModels.length ? ', trying the next option' : ''}`,
          apiErr.status === 404 ? `(${apiErr.message.slice(0, 120)})` : '',
        );
        lastStatus = apiErr.status;
        if (apiErr.status >= 500) sawOverload = true;
        lastAppError = null;
        if (apiErr.status >= 500 && t + 1 < tries) {
          await sleep(RETRY_DELAY_MS);
          continue; // retry the same model once
        }
        break; // 429 (quota), 404 (model not available), 400 or repeated 5xx: next model
      }
    }
  }

  if (lastAppError) throw lastAppError;
  if (lastStatus === 429) {
    throw new AppError(503, 'AI_BUSY', 'The AI service has reached its usage limit. Please try again later.');
  }
  if (sawOverload) {
    throw new AppError(503, 'AI_BUSY', 'The AI service is very busy right now. Please try again in a minute.');
  }
  throw new AppError(502, 'AI_UNAVAILABLE', 'The AI service had a problem. Please try again.');
};

async function loadOwnedResult(attemptId: string, auth: AuthContext) {
  const row = await prisma.result.findUnique({
    where: { attemptId },
    select: { aiReport: true, aiModel: true, aiGeneratedAt: true, attempt: { select: { userId: true } } },
  });
  if (!row || (row.attempt.userId !== auth.userId && auth.role !== 'ADMIN')) throw notFound('Result');
  return row;
}

export async function getAiReport(attemptId: string, auth: AuthContext): Promise<AiReportState> {
  const row = await loadOwnedResult(attemptId, auth);
  if (row.aiReport) {
    return { status: 'ready', report: row.aiReport as unknown as AiReport, model: row.aiModel, generatedAt: row.aiGeneratedAt };
  }
  return aiEnabled() ? { status: 'none' } : { status: 'disabled' };
}

// One generation per result at a time on this server, so double clicks don't use quota twice.
const inFlight = new Map<string, Promise<AiReportState>>();

export async function generateAiReport(
  attemptId: string,
  auth: AuthContext,
  generate: ReportGenerator = geminiReportGenerator,
): Promise<AiReportState> {
  const existing = await getAiReport(attemptId, auth);
  if (existing.status === 'ready') return existing;
  if (existing.status === 'disabled') throw new AppError(503, 'AI_DISABLED', 'AI reports are not set up on this server.');

  const running = inFlight.get(attemptId);
  if (running) return running;

  const job = (async (): Promise<AiReportState> => {
    const view = await getResultView(attemptId, auth);
    // Scores only: no name, email or school is sent to the AI provider.
    const input: AiReportInput = {
      studentClass: view.student.studentClass,
      overall: view.overall,
      personalityType: view.personalityType,
      extroversion: view.extroversion,
      scores: view.scores.map((s) => ({ label: s.label, score: s.score })),
      stream: { label: view.stream.label, reason: view.stream.reason },
      streamAffinity: { ...view.streamAffinity },
      careers: view.careers.slice(0, 5).map((c) => ({ name: c.name, match: c.match, why: c.why, courses: c.courses })),
    };

    const { report, model } = await generate(input);
    const generatedAt = new Date();
    await prisma.result.update({
      where: { attemptId },
      data: { aiReport: report as unknown as Prisma.InputJsonValue, aiModel: model, aiGeneratedAt: generatedAt },
    });
    return { status: 'ready', report, model, generatedAt };
  })();

  inFlight.set(attemptId, job);
  try {
    return await job;
  } finally {
    inFlight.delete(attemptId);
  }
}
