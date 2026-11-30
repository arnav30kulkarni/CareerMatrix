import { Router } from 'express';
import { z } from 'zod';
import type { Prisma } from '../generated/prisma/client.js';
import { questionSetSchema } from '../domain/questionSetSchema.js';
import { requireAuth, requireRole } from '../lib/auth.js';
import { conflict, notFound } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { parse } from '../lib/validate.js';
import { createQuestionSet } from '../services/questionSets.js';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole('ADMIN'));

// ---- Question sets --------------------------------------------------------

adminRouter.get('/question-sets', async (_req, res) => {
  const sets = await prisma.questionSet.findMany({
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      code: true,
      title: true,
      isActive: true,
      createdAt: true,
      _count: { select: { questions: true } },
    },
  });
  // How often each set's questions have been shown in attempts.
  const served = await Promise.all(
    sets.map((s) => prisma.attemptItem.count({ where: { question: { setId: s.id } } })),
  );
  res.json({
    questionSets: sets.map(({ _count, ...s }, i) => ({ ...s, questionCount: _count.questions, timesServed: served[i] ?? 0 })),
  });
});

adminRouter.post('/question-sets', async (req, res) => {
  const data = parse(questionSetSchema, req.body);
  const existing = await prisma.questionSet.findUnique({ where: { code: data.code }, select: { id: true } });
  if (existing) throw conflict('CODE_TAKEN', `A question set with code ${data.code} already exists.`);
  const set = await prisma.$transaction((tx) => createQuestionSet(tx, data));
  res.status(201).json({ questionSet: set });
});

adminRouter.patch('/question-sets/:id', async (req, res) => {
  const { id } = parse(z.object({ id: z.uuid() }), req.params);
  const { isActive } = parse(z.object({ isActive: z.boolean() }), req.body);

  const set = await prisma.$transaction(async (tx) => {
    const current = await tx.questionSet.findUnique({ where: { id }, select: { isActive: true } });
    if (!current) throw notFound('Question set');
    if (current.isActive && !isActive) {
      const active = await tx.questionSet.count({ where: { isActive: true } });
      if (active <= 1) throw conflict('LAST_ACTIVE_SET', 'At least one question set must stay active, or the question bank would be empty.');
    }
    return tx.questionSet.update({
      where: { id },
      data: { isActive },
      select: { id: true, code: true, title: true, isActive: true },
    });
  });
  res.json({ questionSet: set });
});

// ---- Students -------------------------------------------------------------

const studentsQuery = z.object({
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

adminRouter.get('/students', async (req, res) => {
  const { q, page, pageSize } = parse(studentsQuery, req.query);
  const where: Prisma.UserWhereInput = {
    role: 'STUDENT',
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
            { profile: { school: { contains: q, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const [total, users] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        profile: { select: { studentClass: true, school: true } },
        attempts: {
          where: { status: 'SUBMITTED' },
          orderBy: { submittedAt: 'desc' },
          take: 1,
          select: { id: true, submittedAt: true, result: { select: { overall: true, personalityType: true } } },
        },
        _count: { select: { attempts: { where: { status: 'SUBMITTED' } } } },
      },
    }),
  ]);

  res.json({
    page,
    pageSize,
    total,
    students: users.map(({ attempts, _count, ...u }) => ({
      ...u,
      completedAssessments: _count.attempts,
      latest: attempts[0]
        ? {
            attemptId: attempts[0].id,
            submittedAt: attempts[0].submittedAt,
            overall: attempts[0].result?.overall ?? null,
            personalityType: attempts[0].result?.personalityType ?? null,
          }
        : null,
    })),
  });
});
