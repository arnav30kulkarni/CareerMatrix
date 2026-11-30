import type { Prisma } from '../generated/prisma/client.js';
import type { Category } from '../generated/prisma/enums.js';
import type { Db } from '../lib/db.js';
import type { QuestionSetData } from '../domain/questionSetSchema.js';

type QuestionRow = Prisma.QuestionCreateWithoutSetInput;

function buildQuestionRows(data: QuestionSetData): QuestionRow[] {
  const s = data.sections;
  const rows: QuestionRow[] = [];

  const aptitude = (category: Category, qs: QuestionSetData['sections']['MATH']) =>
    qs.forEach((q, i) =>
      rows.push({
        category,
        position: i,
        text: q.text,
        options: { create: q.options.map((text, j) => ({ position: j, text, isCorrect: j === q.correct })) },
      }),
    );

  const likert = (category: Category, qs: QuestionSetData['sections']['CREATIVITY']) =>
    qs.forEach((q, i) => rows.push({ category, position: i, text: q.text, reverse: q.reverse }));

  aptitude('MATH', s.MATH);
  aptitude('SCIENCE', s.SCIENCE);
  aptitude('LANGUAGE', s.LANGUAGE);
  aptitude('COMMERCE', s.COMMERCE);
  likert('CREATIVITY', s.CREATIVITY);
  likert('PERSONALITY', s.PERSONALITY);
  likert('LEADERSHIP', s.LEADERSHIP);
  likert('EQ', s.EQ);
  likert('TECHNICAL', s.TECHNICAL);
  s.INTEREST.forEach((q, i) =>
    rows.push({
      category: 'INTEREST',
      position: i,
      text: q.text,
      options: { create: q.options.map((o, j) => ({ position: j, text: o.text, tags: o.tags })) },
    }),
  );
  return rows;
}

export async function createQuestionSet(db: Db, data: QuestionSetData, isActive = true) {
  return db.questionSet.create({
    data: { code: data.code, title: data.title, isActive, questions: { create: buildQuestionRows(data) } },
    select: { id: true, code: true, title: true, isActive: true, createdAt: true },
  });
}
