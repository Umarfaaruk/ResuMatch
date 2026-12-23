"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  APPLICATION_STATUSES,
  MAX_NOTES_LENGTH,
  nextAppliedDate,
} from "@/lib/applications";
import { isDemo, updateDemoApplications } from "@/lib/demo/session";
import { jobIdFromApplicationId, setNotes, setStatus } from "@/lib/demo/state";
import type { ApplicationStatus } from "@/lib/types";

interface ActionResult {
  ok: boolean;
  error?: string;
}

/**
 * Create or update the current user's application for a job.
 * Sets applied_date when moving into the "applied" state for the first time.
 */
export async function upsertApplication(
  jobId: string,
  status: ApplicationStatus
): Promise<ActionResult> {
  if (!APPLICATION_STATUSES.includes(status)) {
    return { ok: false, error: "Invalid status" };
  }

  if (await isDemo()) {
    return updateDemoApplications((tracked) =>
      setStatus(tracked, jobId, status)
    );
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
  if (await isDemo()) {
    return updateDemoApplications((tracked) =>
      tracked.filter((a) => a.jobId !== jobId || a.status !== "saved")
    );
  }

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
  if (await isDemo()) {
    return updateDemoApplications((tracked) =>
      setNotes(tracked, jobIdFromApplicationId(applicationId), notes)
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated" };

  const { error } = await supabase
    .from("applications")
    .update({ notes: notes.trim().slice(0, MAX_NOTES_LENGTH) || null })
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
  if (!APPLICATION_STATUSES.includes(status)) {
    return { ok: false, error: "Invalid status" };
  }

  if (await isDemo()) {
    return updateDemoApplications((tracked) =>
      setStatus(tracked, jobIdFromApplicationId(applicationId), status)
    );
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
  if (await isDemo()) {
    return updateDemoApplications((tracked) =>
      tracked.filter((a) => a.jobId !== jobIdFromApplicationId(applicationId))
    );
  }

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
