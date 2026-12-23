import type { ApplicationStatus } from "@/lib/types";

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  "saved",
  "applied",
  "interview",
  "rejected",
];

export const MAX_NOTES_LENGTH = 2000;

/**
 * The original applied date survives later moves (applied → interview →
 * rejected); it is stamped once, and cleared when a job goes back to "saved".
 */
export function nextAppliedDate(
  status: ApplicationStatus,
  current: string | null | undefined
): string | null {
  if (status === "saved") return null;
  if (current) return current;
  return status === "rejected" ? null : new Date().toISOString();
}
