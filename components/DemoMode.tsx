"use client";

import * as React from "react";
import { FlaskConical } from "lucide-react";

const DemoContext = React.createContext(false);

export function DemoProvider({
  demo,
  children,
}: {
  demo: boolean;
  children: React.ReactNode;
}) {
  return <DemoContext.Provider value={demo}>{children}</DemoContext.Provider>;
}

/** True while the visitor is exploring on sample data without an account. */
export function useDemo(): boolean {
  return React.useContext(DemoContext);
}

/** Bar shown on every page of the demo. */
export function DemoBanner() {
  if (!useDemo()) return null;
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-warm/40 bg-warm/10 px-4 py-2.5 text-sm text-foreground">
      <FlaskConical className="h-4 w-4 shrink-0 text-warm" />
      <span className="min-w-0 flex-1">
        <strong>Demo mode.</strong> The resume, companies and jobs are samples.
        Your changes stay in this browser until you leave.
      </span>
      <form action="/auth/signout" method="post">
        <button className="font-semibold text-primary hover:underline">
          Exit demo
        </button>
      </form>
    </div>
  );
}

/** Marks AI output that is a prepared example rather than a live answer. */
export function DemoAiNote() {
  if (!useDemo()) return null;
  return (
    <p className="rounded-md bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">
      Sample output for the demo. With an account, the AI writes this from your
      own resume.
    </p>
  );
}
