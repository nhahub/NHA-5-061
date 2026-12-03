// Prisma CLI configuration (used by `prisma migrate`, `prisma generate`, `prisma studio`).
// Prisma 7 does not load env files by itself, so we load them the same way Next.js does
// (.env.local, .env, ...) using @next/env.
import { loadEnvConfig } from "@next/env";
import { defineConfig, env } from "prisma/config";

loadEnvConfig(process.cwd());

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // Used by `prisma migrate reset` (and `prisma db seed`) to refill demo data.
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
