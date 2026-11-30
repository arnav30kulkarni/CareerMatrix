import { z } from 'zod';
import type { Prisma } from '../generated/prisma/client.js';
import type { Category } from '../generated/prisma/enums.js';
import { CATEGORY_ORDER, DIMENSIONS, LIKERT_LABELS, SECTION_COUNT, metaFor } from '../domain/categories.js';
import { validateSectionAnswers, type SectionAnswersInput } from '../domain/answers.js';
import { bestStream, computeScores, rankCareers, streamAffinity, type CareerDefinition } from '../domain/scoring.js';
import { buildScoringInput } from '../domain/scoringInput.js';
import type { AuthContext } from '../lib/auth.js';
import type { Db } from '../lib/db.js';
import { AppError, conflict, notFound } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { shuffle } from '../lib/shuffle.js';
import { drawSection } from '../domain/draw.js';
import { getResultView } from './results.js';

const TOP_CAREERS = 10;

/** Serialises concurrent requests for the same key inside a transaction. */
async function lock(tx: Db, key: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${key}::text))`;
}

const sectionLabel = (index: number) => `Section ${index + 1} (${CATEGORY_ORDER[index]?.label ?? 'unknown'})`;

// ---------------------------------------------------------------------------
// Start / resume
// ---------------------------------------------------------------------------

/**
 * When this student last saw each question, as a timestamp, across all of
 * their earlier attempts (finished or not).
 */
async function lastSeenByQuestion(tx: Db, userId: string): Promise<Map<string, number>> {
  const seen = await tx.attemptItem.findMany({
    where: { attempt: { userId } },
    select: { questionId: true, attempt: { select: { startedAt: true } } },
  });
  const map = new Map<string, number>();
  for (const s of seen) {
    const t = s.attempt.startedAt.getTime();
    if (t > (map.get(s.questionId) ?? -1)) map.set(s.questionId, t);
  }
  return map;
}

/**
 * Returns the student's in-progress attempt, or starts a new one by drawing
 * random questions for every section from the question bank (all active
 * sets), preferring questions the student hasn't seen before. Question and
 * option order are shuffled too.
 */
export async function startOrResumeAttempt(userId: string) {
  const { attemptId, created } = await prisma.$transaction(async (tx) => {
    await lock(tx, `attempt-start:${userId}`);

    const existing = await tx.attempt.findFirst({ where: { userId, status: 'IN_PROGRESS' }, select: { id: true } });
    if (existing) return { attemptId: existing.id, created: false };

    const bank = await tx.question.findMany({
      where: { set: { isActive: true } },
      select: { id: true, category: true, reverse: true, options: { select: { id: true } } },
    });
    const lastSeen = await lastSeenByQuestion(tx, userId);

    const items: Prisma.AttemptItemCreateManyAttemptInput[] = [];
    for (const meta of CATEGORY_ORDER) {
      const pool = bank.filter((q) => q.category === meta.category);
      if (pool.length === 0) {
        throw new AppError(503, 'NO_QUESTION_SETS', 'No questionnaire is available right now.');
      }
      drawSection(pool, meta.drawCount, lastSeen).forEach((q, position) =>
        items.push({
          questionId: q.id,
          category: q.category,
          position,
          optionOrder: meta.kind === 'LIKERT' ? [] : shuffle(q.options.map((o) => o.id)),
        }),
      );
    }

    const attempt = await tx.attempt.create({
      data: { userId, items: { createMany: { data: items } } },
      select: { id: true },
    });
    return { attemptId: attempt.id, created: true };
  });

  return { created, attempt: await getAttemptView(attemptId, { userId, role: 'STUDENT' }) };
}

/** Throws away an unfinished attempt so the student can start again. */
export async function abandonAttempt(attemptId: string, userId: string): Promise<void> {
  const { count } = await prisma.attempt.deleteMany({ where: { id: attemptId, userId, status: 'IN_PROGRESS' } });
  if (count === 0) throw notFound('In-progress assessment');
}

export async function currentAttemptId(userId: string): Promise<string | null> {
  const a = await prisma.attempt.findFirst({ where: { userId, status: 'IN_PROGRESS' }, select: { id: true } });
  return a?.id ?? null;
}

// ---------------------------------------------------------------------------
// Read
// ---------------------------------------------------------------------------

export async function getAttemptView(attemptId: string, auth: AuthContext) {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    select: {
      id: true,
      userId: true,
      status: true,
      sectionsCompleted: true,
      startedAt: true,
      submittedAt: true,
      set: { select: { code: true } },
      items: {
        orderBy: { position: 'asc' },
        select: {
          questionId: true,
          category: true,
          optionOrder: true,
          selectedOptionIds: true,
          likertValue: true,
          answeredAt: true,
          question: { select: { text: true, options: { select: { id: true, text: true } } } },
        },
      },
    },
  });
  // Report "not found" rather than "forbidden" so ids of other students' attempts are not confirmed.
  if (!attempt || (attempt.userId !== auth.userId && auth.role !== 'ADMIN')) throw notFound('Assessment');

  const sections = CATEGORY_ORDER.map((meta, index) => {
    const locked = attempt.status === 'IN_PROGRESS' && index > attempt.sectionsCompleted;
    const questions = locked
      ? []
      : attempt.items
          .filter((i) => i.category === meta.category)
          .map((i) => {
            const textById = new Map(i.question.options.map((o) => [o.id, o.text]));
            return {
              id: i.questionId,
              text: i.question.text,
              options: i.optionOrder.map((id) => ({ id, text: textById.get(id) ?? '' })),
              answer: i.answeredAt
                ? meta.kind === 'LIKERT'
                  ? { value: i.likertValue }
                  : { optionIds: i.selectedOptionIds }
                : null,
            };
          });
    return {
      index,
      category: meta.category,
      slug: meta.slug,
      label: meta.label,
      group: meta.group,
      kind: meta.kind,
      instruction: meta.instruction,
      locked,
      complete: attempt.status === 'SUBMITTED' || index < attempt.sectionsCompleted,
      questionCount: attempt.items.filter((i) => i.category === meta.category).length,
      questions,
    };
  });

  return {
    id: attempt.id,
    status: attempt.status,
    /** Only present on attempts made before questions were drawn from the whole bank. */
    setCode: attempt.set?.code ?? null,
    startedAt: attempt.startedAt,
    submittedAt: attempt.submittedAt,
    sectionsCompleted: attempt.sectionsCompleted,
    sectionCount: SECTION_COUNT,
    likertScale: LIKERT_LABELS,
    sections,
  };
}

// ---------------------------------------------------------------------------
// Save one section
// ---------------------------------------------------------------------------

/**
 * Saves every answer for one section. Rejects the save unless every
 * question in the section is answered, and refuses sections the student
 * has not reached yet, so sections cannot be skipped.
 */
export async function saveSection(attemptId: string, userId: string, index: number, input: SectionAnswersInput) {
  return prisma.$transaction(async (tx) => {
    await lock(tx, `attempt:${attemptId}`);

    const attempt = await tx.attempt.findUnique({
      where: { id: attemptId },
      select: { userId: true, status: true, sectionsCompleted: true },
    });
    if (!attempt || attempt.userId !== userId) throw notFound('Assessment');
    if (attempt.status !== 'IN_PROGRESS') {
      throw conflict('ALREADY_SUBMITTED', 'This assessment has already been submitted and can no longer be changed.');
    }
    if (index > attempt.sectionsCompleted) {
      throw conflict('SECTION_LOCKED', `Finish ${sectionLabel(attempt.sectionsCompleted)} before moving on.`, {
        nextSection: attempt.sectionsCompleted,
      });
    }

    const meta = CATEGORY_ORDER[index]!;
    const items = await tx.attemptItem.findMany({
      where: { attemptId, category: meta.category },
      select: { questionId: true, optionOrder: true },
    });
    const outcome = validateSectionAnswers(
      meta.kind,
      items.map((i) => ({ questionId: i.questionId, optionIds: i.optionOrder })),
      input.answers,
    );
    if (!outcome.ok) {
      throw new AppError(422, 'INCOMPLETE_SECTION', 'Please answer every question in this section before continuing.', {
        problems: outcome.problems,
      });
    }

    const now = new Date();
    for (const a of outcome.answers) {
      await tx.attemptItem.update({
        where: { attemptId_questionId: { attemptId, questionId: a.questionId } },
        data:
          a.kind === 'LIKERT'
            ? { likertValue: a.value, selectedOptionIds: [], answeredAt: now }
            : { selectedOptionIds: a.optionIds, likertValue: null, answeredAt: now },
      });
    }

    let sectionsCompleted = attempt.sectionsCompleted;
    if (index === sectionsCompleted) {
      await tx.attempt.update({ where: { id: attemptId }, data: { sectionsCompleted: { increment: 1 } } });
      sectionsCompleted += 1;
    }

    return {
      sectionsCompleted,
      sectionCount: SECTION_COUNT,
      nextSection: sectionsCompleted < SECTION_COUNT ? sectionsCompleted : null,
      readyToSubmit: sectionsCompleted === SECTION_COUNT,
    };
  });
}

// ---------------------------------------------------------------------------
// Submit
// ---------------------------------------------------------------------------

const careerWeightsSchema = z.partialRecord(z.enum(DIMENSIONS), z.number().min(0).max(1));

async function loadCareers(tx: Db): Promise<CareerDefinition[]> {
  const rows = await tx.career.findMany({ where: { isActive: true } });
  if (rows.length === 0) throw new AppError(503, 'NO_CAREERS', 'Career data is not set up yet.');
  return rows.map((r) => ({
    slug: r.slug,
    name: r.name,
    weights: careerWeightsSchema.parse(r.weights),
    skills: r.skills,
    courses: r.courses,
    futureScope: r.futureScope,
    salary: r.salary,
    growth: r.growth,
  }));
}

const asJson = (v: unknown) => v as Prisma.InputJsonValue;

/** Scores a fully answered attempt and freezes the result. Safe to call twice. */
export async function submitAttempt(attemptId: string, userId: string) {
  await prisma.$transaction(async (tx) => {
    await lock(tx, `attempt:${attemptId}`);

    const attempt = await tx.attempt.findUnique({
      where: { id: attemptId },
      select: {
        userId: true,
        status: true,
        sectionsCompleted: true,
        items: {
          select: {
            category: true,
            selectedOptionIds: true,
            likertValue: true,
            answeredAt: true,
            question: { select: { reverse: true, options: { select: { id: true, isCorrect: true, tags: true } } } },
          },
        },
      },
    });
    if (!attempt || attempt.userId !== userId) throw notFound('Assessment');
    if (attempt.status === 'SUBMITTED') return;

    if (attempt.sectionsCompleted < SECTION_COUNT) {
      throw conflict('INCOMPLETE_ATTEMPT', `${sectionLabel(attempt.sectionsCompleted)} still needs answers.`, {
        nextSection: attempt.sectionsCompleted,
      });
    }
    const unanswered = attempt.items.filter((i) => i.answeredAt === null);
    if (unanswered.length > 0) {
      const categories = [...new Set(unanswered.map((i) => i.category))] as Category[];
      throw conflict('INCOMPLETE_ATTEMPT', 'Some questions still need answers.', {
        sections: categories.map((c) => metaFor(c).label),
      });
    }

    const core = computeScores(buildScoringInput(attempt.items));
    // Weights are scoring internals: keep them out of the stored (and served) snapshot.
    const careers = rankCareers(core.dims, await loadCareers(tx))
      .slice(0, TOP_CAREERS)
      .map(({ weights: _weights, ...career }) => career);

    await tx.result.create({
      data: {
        attemptId,
        dims: asJson(core.dims),
        overall: core.overall,
        extroversion: core.extroversion,
        personalityType: core.personalityType,
        stream: asJson(bestStream(core.dims)),
        streamAffinity: asJson(streamAffinity(core.dims)),
        careers: asJson(careers),
      },
    });
    await tx.attempt.update({ where: { id: attemptId }, data: { status: 'SUBMITTED', submittedAt: new Date() } });
  });

  return getResultView(attemptId, { userId, role: 'STUDENT' });
}
