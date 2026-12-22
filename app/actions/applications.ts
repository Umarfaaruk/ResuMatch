"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ApplicationStatus } from "@/lib/types";

const VALID: ApplicationStatus[] = ["saved", "applied", "interview", "rejected"];

interface ActionResult {
  ok: boolean;
  error?: string;
}

/**
 * The original applied date survives later moves (applied → interview →
 * rejected); it is stamped once, and cleared when a job goes back to "saved".
 */
function nextAppliedDate(
  status: ApplicationStatus,
  current: string | null | undefined
): string | null {
  if (status === "saved") return null;
  if (current) return current;
  return status === "rejected" ? null : new Date().toISOString();
}

/**
 * Create or update the current user's application for a job.
 * Sets applied_date when moving into the "applied" state for the first time.
 */
export async function upsertApplication(
  jobId: string,
  status: ApplicationStatus
): Promise<ActionResult> {
  if (!VALID.includes(status)) {
    return { ok: false, error: "Invalid status" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated" };

  const { data: existing } = await supabase
    .from("applications")
    .select("applied_date")
    .eq("user_id", user.id)
    .eq("job_id", jobId)
    .maybeSingle();

  const { error } = await supabase.from("applications").upsert(
    {
      user_id: user.id,
      job_id: jobId,
      status,
      applied_date: nextAppliedDate(status, existing?.applied_date),
    },
    { onConflict: "user_id,job_id" }
  );

  if (error) return { ok: false, error: error.message };

  revalidatePath("/applications");
  revalidatePath("/dashboard");
  return { ok: true };
}

/**
 * Un-save a job from a job card. Only removes the row while it is still in
 * the "saved" state — applied/interview/rejected history is never deleted
 * from here (use the Applications board for that).
 */
export async function unsaveJob(jobId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated" };

  const { error } = await supabase
    .from("applications")
    .delete()
    .eq("user_id", user.id)
    .eq("job_id", jobId)
    .eq("status", "saved");

  if (error) return { ok: false, error: error.message };

  revalidatePath("/applications");
  revalidatePath("/dashboard");
  revalidatePath("/jobs");
  return { ok: true };
}

/** Save personal notes on an application (recruiter contact, follow-ups…). */
export async function updateApplicationNotes(
  applicationId: string,
  notes: string
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated" };

  const { error } = await supabase
    .from("applications")
    .update({ notes: notes.trim().slice(0, 2000) || null })
    .eq("id", applicationId)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/applications");
  return { ok: true };
}

/** Change the status of an existing application by its id. */
export async function updateApplicationStatus(
  applicationId: string,
  status: ApplicationStatus
): Promise<ActionResult> {
  if (!VALID.includes(status)) {
    return { ok: false, error: "Invalid status" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated" };

  const { data: existing } = await supabase
    .from("applications")
    .select("applied_date")
    .eq("id", applicationId)
    .eq("user_id", user.id)
    .maybeSingle();

  const { error } = await supabase
    .from("applications")
    .update({
      status,
      applied_date: nextAppliedDate(status, existing?.applied_date),
    })
    .eq("id", applicationId)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/applications");
  revalidatePath("/dashboard");
  return { ok: true };
}

/** Remove an application from the tracker. */
export async function deleteApplication(
  applicationId: string
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated" };

  const { error } = await supabase
    .from("applications")
    .delete()
    .eq("id", applicationId)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/applications");
  revalidatePath("/dashboard");
  return { ok: true };
}
