import { existsSync } from "node:fs";

/** Imported first by every script, so the environment is ready before anything reads it. */
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
