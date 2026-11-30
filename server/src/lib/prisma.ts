import { env } from '../config/env.js';
import { createPrismaClient } from './db.js';

export const prisma = createPrismaClient(env.DATABASE_URL);
