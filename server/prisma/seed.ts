/**
 * Idempotent seed: careers are upserted, question sets are created only if
 * their code is new (existing sets are never edited, because past attempts
 * point at their questions), and an admin is created from env if given.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { questionSetSchema } from '../src/domain/questionSetSchema.js';
import { createPrismaClient } from '../src/lib/db.js';
import { createQuestionSet } from '../src/services/questionSets.js';
import { careers } from './data/careers.js';
import { setA } from './data/setA.js';
import { setB } from './data/setB.js';
import { setC } from './data/setC.js';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');
const prisma = createPrismaClient(url);

async function main() {
  for (const c of careers) {
    const data = { name: c.name, weights: c.weights, skills: c.skills, courses: c.courses, futureScope: c.futureScope, salary: c.salary, growth: c.growth };
    await prisma.career.upsert({ where: { slug: c.slug }, create: { slug: c.slug, ...data }, update: data });
  }
  console.log(`Careers: ${careers.length} upserted`);

  for (const raw of [setA, setB, setC]) {
    const data = questionSetSchema.parse(raw);
    const exists = await prisma.questionSet.findUnique({ where: { code: data.code }, select: { id: true } });
    if (exists) {
      console.log(`Question set ${data.code}: already present, left unchanged`);
      continue;
    }
    await prisma.$transaction((tx) => createQuestionSet(tx, data));
    console.log(`Question set ${data.code}: created`);
  }

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    if (adminPassword.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters');
    const existing = await prisma.user.findUnique({ where: { email: adminEmail }, select: { id: true } });
    if (existing) {
      await prisma.user.update({ where: { id: existing.id }, data: { role: 'ADMIN' } });
      console.log(`Admin ${adminEmail}: already exists, role set to ADMIN (password unchanged)`);
    } else {
      await prisma.user.create({
        data: { email: adminEmail, name: 'Admin', role: 'ADMIN', passwordHash: await bcrypt.hash(adminPassword, 12) },
      });
      console.log(`Admin ${adminEmail}: created`);
    }
  } else {
    console.log('Admin: ADMIN_EMAIL / ADMIN_PASSWORD not set, skipped');
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
