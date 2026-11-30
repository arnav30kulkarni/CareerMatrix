import { DIM_LABELS, DIM_TO_SUBJECT, DIMENSIONS } from '../domain/categories.js';
import type { Dims, RankedCareer, StreamAffinity, StreamPick } from '../domain/scoring.js';
import type { AuthContext } from '../lib/auth.js';
import { notFound } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';

export async function getResultView(attemptId: string, auth: AuthContext) {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    select: {
      id: true,
      userId: true,
      submittedAt: true,
      set: { select: { code: true } },
      user: { select: { name: true, profile: true } },
      result: true,
    },
  });
  if (!attempt || (attempt.userId !== auth.userId && auth.role !== 'ADMIN')) throw notFound('Result');
  const r = attempt.result;
  if (!r) throw notFound('Result');

  const dims = r.dims as Dims;
  const scores = DIMENSIONS.map((key) => ({
    key,
    label: DIM_LABELS[key],
    subject: DIM_TO_SUBJECT[key],
    score: dims[key],
  }));
  const sorted = [...scores].sort((a, b) => b.score - a.score);
  const p = attempt.user.profile;

  return {
    attemptId: attempt.id,
    submittedAt: attempt.submittedAt,
    setCode: attempt.set?.code ?? null,
    student: {
      name: attempt.user.name,
      studentClass: p?.studentClass ?? null,
      age: p?.age ?? null,
      gender: p?.gender ?? null,
      school: p?.school ?? null,
    },
    overall: r.overall,
    personalityType: r.personalityType,
    extroversion: r.extroversion,
    scores,
    strengths: sorted.slice(0, 3),
    growthAreas: sorted.slice(-3).reverse(),
    stream: r.stream as unknown as StreamPick,
    streamAffinity: r.streamAffinity as unknown as StreamAffinity,
    // Strip weights in case an older snapshot still has them.
    careers: (r.careers as unknown as RankedCareer[]).map(({ weights: _weights, ...career }) => career),
  };
}

export async function listResults(userId: string) {
  const attempts = await prisma.attempt.findMany({
    where: { userId, status: 'SUBMITTED' },
    orderBy: { submittedAt: 'desc' },
    select: { id: true, submittedAt: true, result: { select: { overall: true, stream: true, careers: true } } },
  });
  return attempts.map((a) => ({
    attemptId: a.id,
    submittedAt: a.submittedAt,
    overall: a.result?.overall ?? null,
    stream: (a.result?.stream as unknown as StreamPick | undefined)?.label ?? null,
    topCareer: (a.result?.careers as unknown as RankedCareer[] | undefined)?.[0]?.name ?? null,
  }));
}
