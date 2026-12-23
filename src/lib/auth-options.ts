import type { BetterAuthOptions } from "better-auth";

export const MIN_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_LENGTH = 128;

/** Shared by the app, the terminal scripts and the Better Auth CLI. */
export const baseAuthOptions = {
  appName: "Scrunity Labs money",
  emailAndPassword: {
    enabled: true,
    minPasswordLength: MIN_PASSWORD_LENGTH,
    maxPasswordLength: MAX_PASSWORD_LENGTH,
  },
  // On in development too, and in the database so it holds across serverless instances.
  rateLimit: {
    enabled: true,
    storage: "database",
    // Slower than the default, so the team code can't be guessed.
    customRules: { "/sign-up/email": { window: 60, max: 5 } },
  },
  telemetry: { enabled: false },
} satisfies BetterAuthOptions;
