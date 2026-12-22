const FALLBACK = "/dashboard";

/**
 * Only allow same-site paths as post-login destinations. The value comes from
 * the query string, so "https://evil.com", "//evil.com", "/\evil.com" and
 * "@evil.com" must all fall back to the dashboard.
 */
export function safeRedirectPath(target: string | null | undefined): string {
  if (!target || !target.startsWith("/")) return FALLBACK;
  try {
    const base = "http://internal.invalid";
    const url = new URL(target, base);
    if (url.origin !== base) return FALLBACK;
    const path = `${url.pathname}${url.search}${url.hash}`;
    // Dot segments can normalize back into a protocol-relative "//host".
    return path.startsWith("//") ? FALLBACK : path;
  } catch {
    return FALLBACK;
  }
}
