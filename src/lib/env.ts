const HELP: Record<string, string> = {
  DATABASE_URL: "Neon's pooled connection string",
  DATABASE_URL_UNPOOLED: "Neon's direct connection string",
  BETTER_AUTH_SECRET: "a random string, e.g. from `openssl rand -base64 32`",
  BETTER_AUTH_URL: "the address the app is served from",
};

export type EnvName =
  | "DATABASE_URL"
  | "DATABASE_URL_UNPOOLED"
  | "BETTER_AUTH_SECRET"
  | "BETTER_AUTH_URL";

/** Reads a server-only variable, or fails with an error that names it (never its value). */
export function requireEnv(name: EnvName): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing environment variable ${name} (${HELP[name]}). Add it to .env.local; see .env.example.`,
    );
  }
  return value;
}
