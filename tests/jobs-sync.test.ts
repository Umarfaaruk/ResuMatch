import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

const day = (ago: number) =>
  new Date(Date.now() - ago * 86_400_000).toISOString().slice(0, 10);

interface Row {
  [key: string]: unknown;
  id: string;
}

/** In-memory stand-in for the few Supabase calls syncJobs makes. */
function fakeSupabase(tables: { jobs: Row[]; applications: Row[] }, failing?: string) {
  const from = (table: "jobs" | "applications") => ({
    select: () => ({
      order: () => ({
        range: async (a: number, b: number) =>
          failing === table
            ? { data: null, error: { message: "boom" } }
            : { data: tables[table].slice(a, b + 1), error: null },
      }),
    }),
    insert: async (rows: Omit<Row, "id">[]) => {
      tables[table].push(
        ...rows.map((r, i) => ({ ...r, id: `new-${tables[table].length + i}` }) as Row)
      );
      return { error: null };
    },
    delete: () => ({
      in: async (_: string, ids: string[]) => {
        tables[table] = tables[table].filter((r) => !ids.includes(r.id));
        return { error: null };
      },
    }),
  });
  return { from } as unknown as SupabaseClient;
}

const adzuna = (id: number, se: string, created = day(1)) => ({
  id,
  title: "Python Developer",
  description: "Python &amp; SQL",
  redirect_url: `https://www.adzuna.in/land/ad/${id}?se=${se}`,
  created,
});

function mockProviders(results: unknown[]) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      Response.json(url.includes("adzuna") ? { results } : {})
    )
  );
}

describe("jobs sync", () => {
  // Provider cooldowns are module state, so each test loads a fresh copy.
  let mod: typeof import("@/lib/jobs-sync");
  beforeEach(async () => {
    vi.resetModules();
    vi.stubEnv("ADZUNA_APP_ID", "id");
    vi.stubEnv("ADZUNA_APP_KEY", "key");
    vi.spyOn(console, "error").mockImplementation(() => {});
    mod = await import("@/lib/jobs-sync");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("recognises an Adzuna ad whose tracking parameters changed", async () => {
    mockProviders([adzuna(1, "new"), adzuna(2, "x")]);
    const tables = {
      jobs: [
        { id: "a", source_url: "https://www.adzuna.in/land/ad/1?se=old", posted_date: day(1) },
      ] as Row[],
      applications: [] as Row[],
    };
    expect(await mod.syncJobs(fakeSupabase(tables))).toEqual({ inserted: 1, pruned: 0 });
  });

  it("skips listings that are already past the cutoff", async () => {
    mockProviders([adzuna(1, "x", day(40))]);
    const tables = { jobs: [] as Row[], applications: [] as Row[] };
    expect(await mod.syncJobs(fakeSupabase(tables))).toEqual({ inserted: 0, pruned: 0 });
  });

  it("purges stale jobs but keeps tracked ones, beyond 1000 applications", async () => {
    mockProviders([adzuna(1, "x")]);
    const stale = (id: string) => ({ id, source_url: `https://x.dev/${id}`, posted_date: day(30) });
    const tables = {
      jobs: [stale("tracked"), stale("untracked")] as Row[],
      applications: [
        ...Array.from({ length: 1000 }, (_, i) => ({ id: `${i}`, job_id: "other" })),
        { id: "last", job_id: "tracked" },
      ] as Row[],
    };
    expect(await mod.syncJobs(fakeSupabase(tables))).toEqual({ inserted: 1, pruned: 1 });
    expect(tables.jobs.map((j) => j.id)).toContain("tracked");
    expect(tables.jobs.map((j) => j.id)).not.toContain("untracked");
  });

  it("deletes nothing when tracked applications cannot be read", async () => {
    mockProviders([adzuna(1, "x")]);
    const tables = {
      jobs: [{ id: "old", source_url: "https://x.dev/1", posted_date: day(30) }] as Row[],
      applications: [] as Row[],
    };
    await expect(mod.syncJobs(fakeSupabase(tables, "applications"))).rejects.toThrow("boom");
    expect(tables.jobs.map((j) => j.id)).toContain("old");
  });

  it("infers level from whole words and decodes ampersands", () => {
    expect(mod.inferLevel("International Sales Engineer")).toBe("mid");
    expect(mod.inferLevel("Software Engineering Intern")).toBe("fresher");
    expect(mod.inferLevel("Jr. Developer")).toBe("junior");
    expect(mod.stripHtml("<p>R&amp;D&nbsp;team</p>")).toBe("R&D team");
  });
});
