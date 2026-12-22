import { describe, expect, it } from "vitest";
import { extractContactHints } from "@/lib/extract";
import { scoreResume } from "@/lib/ats-score";
import {
  buildAtsText,
  formatSkill,
  groupSkills,
  repairInterleavedText,
} from "@/lib/resume-format";
import type { ParsedResume } from "@/lib/types";

const resume: ParsedResume = {
  name: "Aarav Sharma",
  email: "aarav@example.com",
  phone: "+91 98765 43210",
  links: ["github.com/aarav"],
  skills: ["react", "sql"],
  experience: [
    {
      title: "Intern",
      company: "Acme",
      duration: "2025",
      highlights: ["Built a dashboard used by 200 users"],
    },
  ],
  education: [{ degree: "B.Tech", institution: "JNTU", year: "2026" }],
  role_title: "AI Engineer",
  experience_level: "fresher",
};

describe("buildAtsText", () => {
  it("renders every section, with a readable fallback summary", () => {
    const text = buildAtsText(resume);
    for (const part of [
      "Aarav Sharma",
      "SUMMARY",
      "Enthusiastic entry-level AI Engineer skilled in React, SQL.",
      "- Built a dashboard used by 200 users",
      "B.Tech — JNTU (2026)",
    ]) {
      expect(text).toContain(part);
    }
  });
});

describe("skills", () => {
  it("uses canonical casing", () => {
    expect(formatSkill("node.js")).toBe("Node.js");
    expect(formatSkill("d3.js")).toBe("D3.js");
    expect(formatSkill("rest api design")).toBe("REST API Design");
  });

  it("does not match short keywords inside longer words", () => {
    const labels = (s: string) => groupSkills([s]).map((g) => g.label);
    expect(labels("cloud storage")).toEqual(["Databases & Cloud"]);
    expect(labels("organization")).toEqual(["Other"]);
    expect(labels("rag pipelines")).toEqual(["NLP & Generative AI"]);
    expect(labels("github")).toEqual(["Tools & Practices"]);
  });
});

describe("repairInterleavedText", () => {
  it("collapses glyph-interleaved words and keeps legitimate ampersands", () => {
    expect(repairInterleavedText("&D&e&s&i&g&n&e&d& apps")).toBe("Designed apps");
    expect(repairInterleavedText("R&D and Q&A at AT&T")).toBe("R&D and Q&A at AT&T");
  });
});

describe("extractContactHints", () => {
  it("finds name, email, phone and links", () => {
    expect(
      extractContactHints(
        "Aarav Sharma\naarav@example.com | +91 98765 43210\nhttps://github.com/aarav"
      )
    ).toEqual({
      name: "Aarav Sharma",
      email: "aarav@example.com",
      phone: "+91 98765 43210",
      links: ["https://github.com/aarav"],
    });
  });
});

describe("scoreResume", () => {
  it("stays within 0–100 and suggests fixes for the weakest areas", () => {
    const { total, suggestions } = scoreResume(resume);
    expect(total).toBeGreaterThan(0);
    expect(total).toBeLessThanOrEqual(100);
    expect(suggestions).toHaveLength(3);
  });
});
