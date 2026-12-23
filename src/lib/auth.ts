import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/db";
import * as schema from "@/db/auth-schema";
import { baseAuthOptions } from "./auth-options";
import { requireEnv } from "./env";

function createAuth() {
  return betterAuth({
    ...baseAuthOptions,
    emailAndPassword: { ...baseAuthOptions.emailAndPassword, disableSignUp: true },
    secret: requireEnv("BETTER_AUTH_SECRET"),
    baseURL: requireEnv("BETTER_AUTH_URL"),
    database: drizzleAdapter(getDb(), { provider: "pg", schema }),
    plugins: [nextCookies()], // Must stay last.
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  instance ??= createAuth();
  return instance;
}
