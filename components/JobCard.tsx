"use client";

import * as React from "react";
import {
  MapPin,
  Building2,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  Check,
  Loader2,
  CalendarDays,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MatchRing } from "@/components/MatchRing";
import { JobAiActions } from "@/components/JobAiActions";
import { useDemo } from "@/components/DemoMode";
import { useToast } from "@/components/ui/toast";
import { upsertApplication, unsaveJob } from "@/app/actions/applications";
import { categorize } from "@/lib/matching";
import { formatSkill } from "@/lib/resume-format";
import type { BrowsableJob, ApplicationStatus } from "@/lib/types";

interface JobCardProps {
  job: BrowsableJob;
  /** Current tracked status for this job, if any. */
  status?: ApplicationStatus | null;
}

/** Days since posting; Infinity when unparseable. */
export function daysSince(dateStr: string): number {
  const posted = new Date(dateStr);
  if (isNaN(posted.getTime())) return Infinity;
  return Math.max(0, Math.floor((Date.now() - posted.getTime()) / 86_400_000));
}

/** Human-friendly "Posted N days ago" from a YYYY-MM-DD date. */
function postedAgo(dateStr: string): string {
  const days = daysSince(dateStr);
  if (!isFinite(days)) return "";
  if (days === 0) return "Posted today";
  if (days === 1) return "Posted yesterday";
  if (days < 30) return `Posted ${days} days ago`;
  return `Posted ${Math.floor(days / 30)}+ months ago`;
}

export function JobCard({ job, status: initialStatus }: JobCardProps) {
  const { toast } = useToast();
  const demo = useDemo();
  const [status, setStatus] = React.useState<ApplicationStatus | null>(
    initialStatus ?? null
  );
  const [pending, startTransition] = React.useTransition();

  const saved = status !== null;
  const matchedSkills = job.matchedSkills ?? [];
  const missingSkills = job.missingSkills ?? [];
  const posted = postedAgo(job.posted_date);
  const isNew = daysSince(job.posted_date) <= 2;
  const category = categorize(job);

  function handleSave() {
    startTransition(async () => {
      if (!saved) {
        const res = await upsertApplication(job.id, "saved");
        if (res.ok) {
          setStatus("saved");
          toast({ title: "Saved to tracker", variant: "success" });
        } else {
          toast({ title: "Couldn't save", description: res.error, variant: "error" });
        }
      } else if (status === "saved") {
        const res = await unsaveJob(job.id);
        if (res.ok) {
          setStatus(null);
          toast({ title: "Removed from saved jobs" });
        } else {
          toast({ title: "Couldn't remove", description: res.error, variant: "error" });
        }
      } else {
        // Applied/interview/rejected history is managed on the board.
        toast({
          title: "Manage in Applications",
          description: "This job is already in your pipeline — update it on the board.",
        });
      }
    });
  }

  function handleApply() {
    if (job.source_url) {
      window.open(job.source_url, "_blank", "noopener,noreferrer");
    }
    // Already in the pipeline: just reopen the posting. Marking it "applied"
    // again would pull an interview or rejected card back a stage.
    if (status !== null && status !== "saved") return;
    startTransition(async () => {
      const res = await upsertApplication(job.id, "applied");
      if (res.ok) {
        setStatus("applied");
        toast({
          title: "Marked as applied",
          description: demo
            ? "This is a sample job, so there is no page to open."
            : undefined,
          variant: "success",
        });
      } else {
        toast({
          title: "Couldn't mark as applied",
          description: res.error,
          variant: "error",
        });
      }
    });
  }

  return (
    <Card className="flex flex-col p-5 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-semibold text-foreground">
              {job.title}
            </h3>
            {isNew && (
              <Badge variant="warm" className="shrink-0 px-1.5 py-0 text-[10px]">
                NEW
              </Badge>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5" />
              {job.company}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {job.location}
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="px-2 py-0 text-[11px]">
              {category}
            </Badge>
            <span className="inline-flex items-center gap-1 text-xs capitalize text-muted-foreground">
              {job.experience_level}
            </span>
            {posted && (
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <CalendarDays className="h-3 w-3" />
                {posted}
              </span>
            )}
          </div>
        </div>
        {typeof job.matchScore === "number" && (
          <MatchRing score={job.matchScore} />
        )}
      </div>

      {matchedSkills.length > 0 && (
        <div className="mt-4">
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Matched skills
          </p>
          <div className="flex flex-wrap gap-1.5">
            {matchedSkills.slice(0, 6).map((s) => (
              <Badge key={s} variant="success">
                {formatSkill(s)}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {missingSkills.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {matchedSkills.length > 0 ? "Skills to add" : "Required skills"}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {missingSkills.slice(0, 5).map((s) => (
              <Badge key={s} variant="outline">
                {formatSkill(s)}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 flex items-center gap-2 pt-1">
        <Button
          onClick={handleApply}
          disabled={pending || (!job.source_url && !demo)}
          className="flex-1"
        >
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : status === "applied" || status === "interview" ? (
            <Check className="h-4 w-4" />
          ) : (
            <ExternalLink className="h-4 w-4" />
          )}
          {status === "applied" || status === "interview" ? "Applied" : "Apply"}
        </Button>
        <Button
          onClick={handleSave}
          disabled={pending}
          variant={saved ? "secondary" : "outline"}
          size="icon"
          aria-label={saved ? "Saved" : "Save job"}
          title={saved ? "Saved" : "Save job"}
        >
          {saved ? (
            <BookmarkCheck className="h-4 w-4 text-primary" />
          ) : (
            <Bookmark className="h-4 w-4" />
          )}
        </Button>
        <JobAiActions job={job} />
      </div>
    </Card>
  );
}
