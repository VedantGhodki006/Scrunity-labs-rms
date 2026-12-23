const ORIGIN = "http://app.invalid";

/** Where to go after signing in. Only paths inside this app are accepted. */
export function safePath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  try {
    const url = new URL(value, ORIGIN);
    if (url.origin !== ORIGIN) return "/";
    if (url.pathname.startsWith("//") || /^\/(sign-in|sign-up|api)(\/|$)/.test(url.pathname)) return "/";
    return url.pathname + url.search;
  } catch {
    return "/";
  }
}
