import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    // Prisma CLI (migrate, seed) needs a direct connection; poolers like Neon's
    // pooled URL can break migrations. The running app always uses DATABASE_URL.
    url: process.env.DIRECT_DATABASE_URL || env('DATABASE_URL'),
  },
});
