import { deflateRawSync, inflateRawSync } from "node:zlib";
import {
  APPLICATION_STATUSES,
  MAX_NOTES_LENGTH,
  nextAppliedDate,
} from "@/lib/applications";
import type { DemoApplication } from "@/lib/demo/data";
import type { Application, ApplicationStatus, Job } from "@/lib/types";

// Browsers drop cookies over 4096 bytes, name and attributes included.
const MAX_COOKIE_VALUE = 3800;
// A tiny compressed cookie must not be able to expand without limit.
const MAX_INFLATED = 64 * 1024;

const ID_PREFIX = "demo-app-";

/** Compact cookie value for `value`, or null when it would not fit. */
export function encodeState(value: unknown): string | null {
  const encoded = deflateRawSync(JSON.stringify(value)).toString("base64url");
  return encoded.length <= MAX_COOKIE_VALUE ? encoded : null;
}

/** Inverse of `encodeState`; null for a missing or damaged cookie. */
export function decodeState(raw: string | undefined): unknown {
  if (!raw) return null;
  try {
    const json = inflateRawSync(Buffer.from(raw, "base64url"), {
      maxOutputLength: MAX_INFLATED,
    }).toString();
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function isDemoApplications(value: unknown): value is DemoApplication[] {
  return (
    Array.isArray(value) &&
    value.every(
      (a) =>
        typeof a?.jobId === "string" &&
        APPLICATION_STATUSES.includes(a.status) &&
        (a.appliedDate === null || typeof a.appliedDate === "string") &&
        (a.notes === null || typeof a.notes === "string"),
    )
  );
}

export function jobIdFromApplicationId(applicationId: string): string {
  return applicationId.replace(ID_PREFIX, "");
}

/** Joins tracked jobs with their listings, in the shape the pages expect. */
export function toApplications(
  tracked: DemoApplication[],
  jobs: Job[],
): Application[] {
  const byId = new Map(jobs.map((job) => [job.id, job]));
  return tracked.flatMap((a) => {
    const job = byId.get(a.jobId);
    if (!job) return [];
    return {
      id: `${ID_PREFIX}${a.jobId}`,
      user_id: "demo-user",
      job_id: a.jobId,
      status: a.status,
      applied_date: a.appliedDate,
      notes: a.notes,
      job,
    };
  });
}

/** Tracks the job if it is new (newest first), otherwise moves its card. */
export function setStatus(
  tracked: DemoApplication[],
  jobId: string,
  status: ApplicationStatus,
): DemoApplication[] {
  const existing = tracked.find((a) => a.jobId === jobId);
  const next: DemoApplication = {
    jobId,
    status,
    appliedDate: nextAppliedDate(status, existing?.appliedDate),
    notes: existing?.notes ?? null,
  };
  return existing
    ? tracked.map((a) => (a.jobId === jobId ? next : a))
    : [next, ...tracked];
}

export function setNotes(
  tracked: DemoApplication[],
  jobId: string,
  notes: string,
): DemoApplication[] {
  const trimmed = notes.trim().slice(0, MAX_NOTES_LENGTH) || null;
  return tracked.map((a) => (a.jobId === jobId ? { ...a, notes: trimmed } : a));
}
