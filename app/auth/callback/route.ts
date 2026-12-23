import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DEMO_COOKIE } from "@/lib/demo/cookie";
import { safeRedirectPath } from "@/lib/safe-redirect";

// Handles the OAuth / email-confirmation redirect: exchanges the `code`
// for a session, then forwards the user to their intended destination.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeRedirectPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // In production behind a proxy, prefer the forwarded host.
      const forwardedHost = request.headers.get("x-forwarded-host");
      const isLocalEnv = process.env.NODE_ENV === "development";
      const base =
        forwardedHost && !isLocalEnv ? `https://${forwardedHost}` : origin;
      const response = NextResponse.redirect(`${base}${next}`);
      // A real session replaces the demo, so the account's own data shows.
      response.cookies.delete(DEMO_COOKIE);
      return response;
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_failed`);
}
