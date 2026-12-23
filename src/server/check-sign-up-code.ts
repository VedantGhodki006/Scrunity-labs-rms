import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { SIGN_UP_ERRORS } from "@/lib/sign-up-code";

const digest = (value: string) => createHash("sha256").update(value).digest();

/**
 * Everyone with an account sees all the money, so an account needs the team's code.
 * Returns what is wrong, or null. With no code set, nobody can sign up.
 */
export function checkSignUpCode(sent: string | null | undefined, expected: string | undefined) {
  const wanted = expected?.trim();
  if (!wanted) return SIGN_UP_ERRORS.closed;
  let given: string;
  try {
    given = decodeURIComponent(sent ?? "").trim();
  } catch {
    return SIGN_UP_ERRORS.wrongCode;
  }
  return timingSafeEqual(digest(given), digest(wanted)) ? null : SIGN_UP_ERRORS.wrongCode;
}
