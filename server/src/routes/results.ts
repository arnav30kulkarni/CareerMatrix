import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { authOf, requireAuth } from '../lib/auth.js';
import { AppError } from '../lib/errors.js';
import { parse } from '../lib/validate.js';
import { generateAiReport, getAiReport } from '../services/aiReport.js';
import { getResultView, listResults } from '../services/results.js';

const attemptParams = z.object({ attemptId: z.uuid() });

// Each AI report costs money, so cap generations per student.
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => req.auth?.userId ?? 'anonymous',
  handler: (_req, _res, next) =>
    next(new AppError(429, 'TOO_MANY_AI_REPORTS', 'You have generated a lot of AI reports. Please try again in an hour.')),
});

export const resultsRouter = Router();
resultsRouter.use(requireAuth);

resultsRouter.get('/', async (req, res) => {
  res.json({ results: await listResults(authOf(req).userId) });
});

resultsRouter.get('/:attemptId', async (req, res) => {
  const { attemptId } = parse(attemptParams, req.params);
  res.json({ result: await getResultView(attemptId, authOf(req)) });
});

/** The stored AI report, or whether one can be generated. */
resultsRouter.get('/:attemptId/ai-report', async (req, res) => {
  const { attemptId } = parse(attemptParams, req.params);
  res.json({ aiReport: await getAiReport(attemptId, authOf(req)) });
});

/** Generates the AI report if it doesn't exist yet. Safe to call twice. */
resultsRouter.post('/:attemptId/ai-report', aiLimiter, async (req, res) => {
  const { attemptId } = parse(attemptParams, req.params);
  res.json({ aiReport: await generateAiReport(attemptId, authOf(req)) });
});
