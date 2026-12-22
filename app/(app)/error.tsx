"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shown inside the app shell when a page fails to load its data. */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center gap-3 py-24 text-center">
      <AlertTriangle className="h-8 w-8 text-warm" />
      <h1 className="text-xl font-semibold text-foreground">
        Something went wrong
      </h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        We couldn&apos;t load this page. Your data is safe. Please try again.
      </p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
