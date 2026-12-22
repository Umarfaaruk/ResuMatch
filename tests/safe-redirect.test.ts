import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "@/lib/safe-redirect";

describe("safeRedirectPath", () => {
  it("keeps same-site paths", () => {
    expect(safeRedirectPath("/jobs?q=react#top")).toBe("/jobs?q=react#top");
  });

  it.each([
    null,
    "",
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "/\t/evil.com",
    "/..//evil.com",
    "@evil.com",
    "javascript:alert(1)",
  ])("falls back for %j", (target) => {
    expect(safeRedirectPath(target)).toBe("/dashboard");
  });
});
