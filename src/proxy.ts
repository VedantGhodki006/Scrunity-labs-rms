import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

const SIGNED_OUT_PATHS = ["/sign-in", "/sign-up"];

/**
 * A convenience, not a check: a cookie being present doesn't prove it is valid.
 * requireUser() is what actually protects every query and action.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const path = pathname + search;

  if (request.method === "GET" && !SIGNED_OUT_PATHS.includes(pathname) && !getSessionCookie(request)) {
    const url = new URL("/sign-in", request.url);
    if (path !== "/") url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  const headers = new Headers(request.headers);
  headers.set("x-app-path", path);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!api/|_next/|favicon.ico|.*\\.(?:svg|png|ico|webmanifest)$).*)"],
};
