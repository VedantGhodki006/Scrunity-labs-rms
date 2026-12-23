import { requireEnv, type EnvName } from "@/lib/env";

/** Fail when the server starts, not on someone's first request. */
export function register() {
  const names: EnvName[] = ["DATABASE_URL", "BETTER_AUTH_SECRET", "BETTER_AUTH_URL"];
  for (const name of names) requireEnv(name);
}
