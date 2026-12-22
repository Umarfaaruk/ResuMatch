import { describe, expect, it } from "vitest";
import { categorize, getMatchedJobs, isInternship } from "@/lib/matching";
import { getSkillGaps, resourceForSkill } from "@/lib/resources";
import type { Job, ParsedResume } from "@/lib/types";

const job = (over: Partial<Job>): Job => ({
  id: over.title ?? "job",
  title: "Developer",
  company: "Acme",
  location: "Remote",
  description: "",
  required_skills: [],
  role_title: "",
  experience_level: "fresher",
  source_url: null,
  posted_date: "2026-01-01",
  ...over,
});

const resume: ParsedResume = {
  skills: ["react", "typescript"],
  experience: [],
  education: [],
  role_title: "Frontend Developer",
  experience_level: "fresher",
};

describe("categorize", () => {
  it.each([
    ["Backend Developer", ["postgresql", "react"], "Backend"],
    ["React Native Developer", [], "Mobile"],
    ["Software Engineer", ["django"], "Backend"],
    ["MERN Developer", [], "Full Stack"],
    ["Office Manager", [], "Other"],
  ])("%s → %s", (title, required_skills, expected) => {
    expect(categorize(job({ title, required_skills }))).toBe(expected);
  });
});

describe("getMatchedJobs", () => {
  it("ranks the best fit first and splits matched and missing skills", () => {
    const [first, second] = getMatchedJobs(resume, [
      job({ title: "Data", role_title: "Data Analyst", required_skills: ["sql"] }),
      job({
        title: "FE",
        role_title: "Frontend Developer",
        required_skills: ["React", "TypeScript"],
      }),
    ]);
    expect(first.title).toBe("FE");
    expect(first.matchScore).toBe(100);
    expect(second.missingSkills).toEqual(["sql"]);
  });
});

describe("isInternship", () => {
  it("does not match 'International'", () => {
    expect(isInternship({ title: "Data Intern", role_title: "" })).toBe(true);
    expect(isInternship({ title: "International Sales", role_title: "" })).toBe(false);
  });
});

describe("skill gaps", () => {
  it("resolves hyphenated and dotted skill names to a course", () => {
    expect(resourceForSkill("scikit-learn").name).toContain("Machine Learning");
    expect(resourceForSkill("Node.js").name).toContain("Node");
  });

  it("counts a skill once per job and returns the most common first", () => {
    const matches = getMatchedJobs(resume, [
      job({ id: "1", required_skills: ["sql", "docker"] }),
      job({ id: "2", required_skills: ["docker"] }),
    ]);
    expect(getSkillGaps(matches, 1).map((g) => g.skill)).toEqual(["docker"]);
  });
});
