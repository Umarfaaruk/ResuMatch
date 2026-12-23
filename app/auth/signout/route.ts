import { NextResponse } from "next/server";
import {
  DEMO_APPS_COOKIE,
  DEMO_COOKIE,
  DEMO_RESUME_COOKIE,
} from "@/lib/demo/cookie";
import { isDemo } from "@/lib/demo/session";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  if (await isDemo()) {
    const response = NextResponse.redirect(new URL("/", request.url), {
      status: 303,
    });
    for (const name of [DEMO_COOKIE, DEMO_APPS_COOKIE, DEMO_RESUME_COOKIE]) {
      response.cookies.delete(name);
    }
    return response;
  }

  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/login", request.url), {
    status: 303,
  });
}
