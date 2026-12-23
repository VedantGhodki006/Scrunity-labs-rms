/** Read only by `npm run auth:generate`, to work out which tables Better Auth needs. */
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { baseAuthOptions } from "../src/lib/auth-options";

export const auth = betterAuth({
  ...baseAuthOptions,
  secret: "schema-generation-only-never-used-to-sign",
  baseURL: "http://localhost:3000",
  database: drizzleAdapter({}, { provider: "pg" }),
});
