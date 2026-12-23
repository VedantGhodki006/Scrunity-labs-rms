import "server-only";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/db";
import * as schema from "@/db/auth-schema";
import { checkSignUpCode } from "@/server/check-sign-up-code";
import { baseAuthOptions } from "./auth-options";
import { requireEnv } from "./env";
import { SIGN_UP_CODE_HEADER } from "./sign-up-code";

function createAuth() {
  return betterAuth({
    ...baseAuthOptions,
    secret: requireEnv("BETTER_AUTH_SECRET"),
    baseURL: requireEnv("BETTER_AUTH_URL"),
    database: drizzleAdapter(getDb(), { provider: "pg", schema }),
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email") return;
        const code = checkSignUpCode(ctx.headers?.get(SIGN_UP_CODE_HEADER), process.env.SIGN_UP_CODE);
        if (code) throw new APIError("FORBIDDEN", { code, message: "Sign-up was refused." });
      }),
    },
    plugins: [nextCookies()], // Must stay last.
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  instance ??= createAuth();
  return instance;
}
