import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";
import { requireEnv } from "./src/lib/env";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

// Generating SQL needs no database. Applying it uses Neon's direct connection.
const url = process.argv.includes("migrate") ? requireEnv("DATABASE_URL_UNPOOLED") : "";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dbCredentials: { url },
  strict: true,
});
