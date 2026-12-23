import { describe, expect, it } from "vitest";
import { demoCoverLetter, demoTailoredResume } from "@/lib/demo/ai";
import {
  DEMO_RESUME,
  demoJobs,
  initialDemoApplications,
} from "@/lib/demo/data";
import {
  decodeState,
  encodeState,
  isDemoApplications,
  setNotes,
  setStatus,
  toApplications,
} from "@/lib/demo/state";
import { getMatchedJobs } from "@/lib/matching";
import { buildAtsText } from "@/lib/resume-format";

describe("demo state cookie", () => {
  it("round-trips and fits a cookie with every job tracked", () => {
    const all = demoJobs().reduce(
      (tracked, job) => setStatus(tracked, job.id, "applied"),
      initialDemoApplications(),
    );
    const encoded = encodeState(all);
    expect(encoded).not.toBeNull();
    expect(decodeState(encoded!)).toEqual(all);
    expect(
      encodeState({ parsed: DEMO_RESUME, atsText: buildAtsText(DEMO_RESUME) }),
    ).not.toBeNull();
  });

  it("refuses state too large for a cookie", () => {
    const noise = Array.from({ length: 5000 }, (_, i) => (i * 7919) % 9973);
    expect(encodeState(noise)).toBeNull();
  });

  it("ignores a missing, damaged or malformed cookie", () => {
    expect(decodeState(undefined)).toBeNull();
    expect(decodeState("not-a-state")).toBeNull();
    expect(isDemoApplications([{ jobId: "demo-job-1", status: "hired" }])).toBe(
      false,
    );
  });
});

describe("demo tracker", () => {
  it("seeds only listings that exist, in every column", () => {
    const seeded = initialDemoApplications();
    const apps = toApplications(seeded, demoJobs());
    expect(apps).toHaveLength(seeded.length);
    expect(new Set(apps.map((a) => a.status)).size).toBe(4);
  });

  it("keeps notes and the applied date when a card moves", () => {
    let tracked = setStatus([], "demo-job-1", "applied");
    const { appliedDate } = tracked[0];
    tracked = setNotes(tracked, "demo-job-1", "  call back  ");
    tracked = setStatus(tracked, "demo-job-1", "interview");
    expect(appliedDate).not.toBeNull();
    expect(tracked).toEqual([
      {
        jobId: "demo-job-1",
        status: "interview",
        appliedDate,
        notes: "call back",
      },
    ]);
  });
});

describe("demo AI samples", () => {
  it("never claims a skill the resume lacks", () => {
    for (const job of demoJobs()) {
      const [match] = getMatchedJobs(DEMO_RESUME, [job], 1);
      const tailored = demoTailoredResume(DEMO_RESUME, "RESUME", job);
      expect(tailored.addedKeywords).toHaveLength(match.matchedSkills.length);
      expect(demoCoverLetter(DEMO_RESUME, job)).not.toMatch(/undefined|null/);
    }
  });
});
