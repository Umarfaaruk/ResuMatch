import { NextResponse } from "next/server";
import { DEMO_COOKIE } from "@/lib/demo/cookie";

/** Starts the no-login demo and opens the dashboard on sample data. */
export async function GET(request: Request) {
  const response = NextResponse.redirect(new URL("/dashboard", request.url));
  // A session cookie, readable by the login form so signing in can end it.
  response.cookies.set(DEMO_COOKIE, "1", { sameSite: "lax", path: "/" });
  return response;
}
