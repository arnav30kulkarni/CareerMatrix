import type { CookieOptions, NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import type { Role } from '../generated/prisma/enums.js';
import { forbidden, unauthorized } from './errors.js';

export const AUTH_COOKIE = 'cm_token';

export interface AuthContext {
  userId: string;
  role: Role;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

interface TokenPayload {
  sub: string;
  role: Role;
}

export function signToken(ctx: AuthContext): string {
  const payload: TokenPayload = { sub: ctx.userId, role: ctx.role };
  return jwt.sign(payload, env.JWT_SECRET, { algorithm: 'HS256', expiresIn: env.JWT_TTL_HOURS * 3600 });
}

function verifyToken(token: string): AuthContext | null {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    if (typeof decoded !== 'object' || typeof decoded.sub !== 'string') return null;
    const role = (decoded as Partial<TokenPayload>).role;
    if (role !== 'STUDENT' && role !== 'ADMIN') return null;
    return { userId: decoded.sub, role };
  } catch {
    return null;
  }
}

function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    path: '/',
  };
}

export function setAuthCookie(res: Response, ctx: AuthContext): void {
  res.cookie(AUTH_COOKIE, signToken(ctx), { ...cookieOptions(), maxAge: env.JWT_TTL_HOURS * 3600 * 1000 });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE, cookieOptions());
}

function tokenFrom(req: Request): string | undefined {
  const cookie = (req.cookies as Record<string, string> | undefined)?.[AUTH_COOKIE];
  if (cookie) return cookie;
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return undefined;
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = tokenFrom(req);
  const ctx = token ? verifyToken(token) : null;
  if (!ctx) return next(unauthorized());
  req.auth = ctx;
  next();
}

export function requireRole(role: Role) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) return next(unauthorized());
    if (req.auth.role !== role) return next(forbidden());
    next();
  };
}

/** For handlers mounted behind requireAuth. */
export function authOf(req: Request): AuthContext {
  if (!req.auth) throw unauthorized();
  return req.auth;
}
