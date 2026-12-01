import 'dotenv/config';
import { z } from 'zod';

const boolish = z
  .enum(['true', 'false', '1', '0'])
  .transform((v) => v === 'true' || v === '1');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_TTL_HOURS: z.coerce.number().int().positive().default(168),
  /** Comma-separated list of origins allowed to call the API with cookies. */
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  /**
   * Set when running behind reverse proxies so rate limits see the real client IP.
   * true = 1 proxy; a number = that many proxies in front of the app.
   */
  TRUST_PROXY: z
    .string()
    .default('false')
    .transform((v, ctx) => {
      if (v === 'true') return 1;
      if (v === 'false' || v === '0') return 0;
      const n = Number(v);
      if (Number.isInteger(n) && n > 0 && n < 10) return n;
      ctx.addIssue({ code: 'custom', message: 'TRUST_PROXY must be true, false or a number of proxies (1-9)' });
      return z.NEVER;
    }),
  COOKIE_SECURE: boolish.optional(),
  /** Folder with the built React app. When set, the API also serves the frontend (single-container deploy). */
  STATIC_DIR: z.string().trim().optional(),
  /** Gemini API key for AI reports (free tier works). Leave empty to turn the AI report off. */
  GEMINI_API_KEY: z.string().trim().optional(),
  AI_MODEL: z.string().trim().min(1).default('gemini-3.8-flash'),
  /** Tried in order when the main model is overloaded or out of quota (comma-separated). */
  AI_FALLBACK_MODELS: z.string().default('gemini-3.6-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) console.error(`  ${issue.path.join('.')}: ${issue.message}`);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  clientOrigins: parsed.data.CLIENT_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean),
  cookieSecure: parsed.data.COOKIE_SECURE ?? parsed.data.NODE_ENV === 'production',
  geminiApiKey: parsed.data.GEMINI_API_KEY || null,
  aiModels: [
    parsed.data.AI_MODEL,
    ...parsed.data.AI_FALLBACK_MODELS.split(',').map((m) => m.trim()).filter((m) => m && m !== parsed.data.AI_MODEL),
  ],
};
