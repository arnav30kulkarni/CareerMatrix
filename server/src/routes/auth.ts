import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { Prisma } from '../generated/prisma/client.js';
import { authOf, clearAuthCookie, requireAuth, setAuthCookie } from '../lib/auth.js';
import { AppError, conflict, unauthorized } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { parse } from '../lib/validate.js';

const BCRYPT_ROUNDS = 12;
// Compared against when the email is unknown, so login takes the same time either way.
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser-not-a-real-password', BCRYPT_ROUNDS);

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')).pipe(z.string().max(254));
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters')
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), 'Password must contain a letter and a number');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(80),
  email,
  password,
  studentClass: z.int().min(10).max(12),
  age: z.int().min(10).max(25).optional(),
  gender: z.enum(['Female', 'Male', 'Other', 'Prefer not to say']).optional(),
  school: z.string().trim().max(120).optional(),
});

const loginSchema = z.object({
  email,
  password: z.string().min(1).max(72),
});

const userSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  createdAt: true,
  profile: { select: { studentClass: true, age: true, gender: true, school: true } },
} satisfies Prisma.UserSelect;

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many attempts. Please wait a few minutes and try again.')),
});

export const authRouter = Router();

authRouter.post('/register', authLimiter, async (req, res) => {
  const body = parse(registerSchema, req.body);
  const passwordHash = await bcrypt.hash(body.password, BCRYPT_ROUNDS);
  try {
    const user = await prisma.user.create({
      data: {
        email: body.email,
        name: body.name,
        passwordHash,
        profile: {
          create: { studentClass: body.studentClass, age: body.age, gender: body.gender, school: body.school || null },
        },
      },
      select: userSelect,
    });
    setAuthCookie(res, { userId: user.id, role: user.role });
    res.status(201).json({ user });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw conflict('EMAIL_TAKEN', 'An account with this email already exists. Try logging in.');
    }
    throw err;
  }
});

authRouter.post('/login', authLimiter, async (req, res) => {
  const body = parse(loginSchema, req.body);
  const found = await prisma.user.findUnique({ where: { email: body.email }, select: { ...userSelect, passwordHash: true } });
  const ok = await bcrypt.compare(body.password, found?.passwordHash ?? DUMMY_HASH);
  if (!found || !ok) throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');

  const { passwordHash: _omit, ...user } = found;
  setAuthCookie(res, { userId: user.id, role: user.role });
  res.json({ user });
});

authRouter.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.status(204).end();
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: authOf(req).userId }, select: userSelect });
  if (!user) {
    clearAuthCookie(res);
    throw unauthorized();
  }
  res.json({ user });
});
