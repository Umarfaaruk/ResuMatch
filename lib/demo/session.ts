import "server-only";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import {
  DEMO_APPS_COOKIE,
  DEMO_COOKIE,
  DEMO_RESUME_COOKIE,
} from "@/lib/demo/cookie";
import {
  DEMO_RESUME,
  demoJobs,
  demoResumeRow,
  initialDemoApplications,
  type DemoApplication,
} from "@/lib/demo/data";
import {
  decodeState,
  encodeState,
  isDemoApplications,
  toApplications,
} from "@/lib/demo/state";
import { cleanParsedResume } from "@/lib/resume-format";
import type { Application, ParsedResume, Resume } from "@/lib/types";

// A visitor's changes live only in their own session cookies: no account, no
// database, and nothing left on the server when the browser closes.

interface StoredResume {
  parsed: ParsedResume;
  atsText: string | null;
}

interface DemoResult {
  ok: boolean;
  error?: string;
}

const TOO_BIG =
  "That's more than the demo can hold. Shorten the text a little, or sign up to save it.";

export async function isDemo(): Promise<boolean> {
  return (await cookies()).get(DEMO_COOKIE)?.value === "1";
}

async function readTracked(): Promise<DemoApplication[]> {
  const stored = decodeState((await cookies()).get(DEMO_APPS_COOKIE)?.value);
  return isDemoApplications(stored) ? stored : initialDemoApplications();
}

export async function getDemoApplications(): Promise<Application[]> {
  return toApplications(await readTracked(), demoJobs());
}

export async function updateDemoApplications(
  change: (tracked: DemoApplication[]) => DemoApplication[]
): Promise<DemoResult> {
  const saved = await writeState(DEMO_APPS_COOKIE, change(await readTracked()));
  if (!saved) return { ok: false, error: TOO_BIG };
  revalidatePath("/applications");
  revalidatePath("/dashboard");
  revalidatePath("/jobs");
  return { ok: true };
}

export async function getDemoResume(): Promise<Resume> {
  const stored = decodeState(
    (await cookies()).get(DEMO_RESUME_COOKIE)?.value
  ) as StoredResume | null;
  if (!Array.isArray(stored?.parsed?.skills)) {
    return demoResumeRow(DEMO_RESUME, null);
  }
  return demoResumeRow(cleanParsedResume(stored.parsed), stored.atsText ?? null);
}

export async function saveDemoResume(resume: StoredResume): Promise<DemoResult> {
  const saved = await writeState(DEMO_RESUME_COOKIE, resume);
  if (!saved) return { ok: false, error: TOO_BIG };
  revalidatePath("/resume");
  revalidatePath("/dashboard");
  return { ok: true };
}

async function writeState(name: string, value: unknown): Promise<boolean> {
  const encoded = encodeState(value);
  if (!encoded) return false;
  (await cookies()).set(name, encoded, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  return true;
}
