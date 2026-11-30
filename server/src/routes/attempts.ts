import { Router } from 'express';
import { z } from 'zod';
import { SECTION_COUNT } from '../domain/categories.js';
import { sectionAnswersSchema } from '../domain/answers.js';
import { authOf, requireAuth } from '../lib/auth.js';
import { parse } from '../lib/validate.js';
import {
  abandonAttempt,
  currentAttemptId,
  getAttemptView,
  saveSection,
  startOrResumeAttempt,
  submitAttempt,
} from '../services/attempts.js';

const idParams = z.object({ id: z.uuid() });
const sectionParams = z.object({
  id: z.uuid(),
  index: z.coerce.number().int().min(0).max(SECTION_COUNT - 1),
});

export const attemptsRouter = Router();
attemptsRouter.use(requireAuth);

/** Start a new assessment, or resume the one already in progress. */
attemptsRouter.post('/', async (req, res) => {
  const { created, attempt } = await startOrResumeAttempt(authOf(req).userId);
  res.status(created ? 201 : 200).json({ attempt });
});

/** The in-progress assessment, if any. */
attemptsRouter.get('/current', async (req, res) => {
  const auth = authOf(req);
  const id = await currentAttemptId(auth.userId);
  res.json({ attempt: id ? await getAttemptView(id, auth) : null });
});

attemptsRouter.get('/:id', async (req, res) => {
  const { id } = parse(idParams, req.params);
  res.json({ attempt: await getAttemptView(id, authOf(req)) });
});

/** Save all answers for one section. Every question in it must be answered. */
attemptsRouter.put('/:id/sections/:index', async (req, res) => {
  const { id, index } = parse(sectionParams, req.params);
  const body = parse(sectionAnswersSchema, req.body);
  res.json({ progress: await saveSection(id, authOf(req).userId, index, body) });
});

attemptsRouter.post('/:id/submit', async (req, res) => {
  const { id } = parse(idParams, req.params);
  res.json({ result: await submitAttempt(id, authOf(req).userId) });
});

attemptsRouter.delete('/:id', async (req, res) => {
  const { id } = parse(idParams, req.params);
  await abandonAttempt(id, authOf(req).userId);
  res.status(204).end();
});
