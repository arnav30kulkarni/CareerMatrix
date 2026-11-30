import { Router } from 'express';
import { z } from 'zod';
import { authOf, requireAuth } from '../lib/auth.js';
import { parse } from '../lib/validate.js';
import { getResultView, listResults } from '../services/results.js';

export const resultsRouter = Router();
resultsRouter.use(requireAuth);

resultsRouter.get('/', async (req, res) => {
  res.json({ results: await listResults(authOf(req).userId) });
});

resultsRouter.get('/:attemptId', async (req, res) => {
  const { attemptId } = parse(z.object({ attemptId: z.uuid() }), req.params);
  res.json({ result: await getResultView(attemptId, authOf(req)) });
});
