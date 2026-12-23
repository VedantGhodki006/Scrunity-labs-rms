import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getDb } from "../src/db";
import * as schema from "../src/db/auth-schema";
import { baseAuthOptions } from "../src/lib/auth-options";
import { requireEnv } from "../src/lib/env";

/** Sign-up works on this instance. It is for terminal scripts only: never import it from src/. */
export function createAdminAuth() {
  return betterAuth({
    ...baseAuthOptions,
    emailAndPassword: { ...baseAuthOptions.emailAndPassword, disableSignUp: false, autoSignIn: false },
    secret: requireEnv("BETTER_AUTH_SECRET"),
    baseURL: requireEnv("BETTER_AUTH_URL"),
    database: drizzleAdapter(getDb(), { provider: "pg", schema }),
  });
}
