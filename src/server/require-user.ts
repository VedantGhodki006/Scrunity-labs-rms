import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "@/lib/auth";

/** Set by proxy.ts, so an expired session can come back to the page it was on. */
export const PATH_HEADER = "x-app-path";

export class SignedOutError extends Error {
  constructor() {
    super("You're signed out. Sign in again, then retry.");
  }
}

const readUser = cache(async () => {
  // Read first: this is what stops a build from going any further, to auth or the database.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  return session?.user ?? null;
});

/**
 * Checks the session against the database. Every query and action calls this.
 * Pages are sent to sign-in. Actions are refused, so what was typed isn't lost.
 */
export async function requireUser(whenSignedOut: "redirect" | "throw" = "redirect") {
  const user = await readUser();
  if (user) return { id: user.id, name: user.name, email: user.email };
  if (whenSignedOut === "throw") throw new SignedOutError();
  const path = (await headers()).get(PATH_HEADER) ?? "/";
  redirect(`/sign-in?next=${encodeURIComponent(path)}`);
}
