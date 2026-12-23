"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getDemoResume, isDemo, saveDemoResume } from "@/lib/demo/session";
import { parseResumeText } from "@/lib/groq";
import { buildAtsText, buildHumanizedText } from "@/lib/resume-format";
import {
  BUILDER_FILE_PATH,
  type ExperienceLevel,
  type ParsedResume,
} from "@/lib/types";

export interface BuilderInput {
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  links?: string[];
  summary?: string;
  skills?: string[];
  experience?: {
    title: string;
    company: string;
    duration: string;
    highlights: string[];
  }[];
  projects?: { name: string; description: string; tech: string[] }[];
  education?: { degree: string; institution: string; year: string }[];
  role_title?: string;
  experience_level?: ExperienceLevel;
}

const LEVELS: ExperienceLevel[] = ["fresher", "junior", "mid"];

function clean(s?: string): string {
  return (s ?? "").trim();
}
function cleanArr(a?: string[]): string[] {
  return (a ?? []).map((x) => clean(x)).filter(Boolean);
}

/**
 * Save manual edits made to the optimized resume text on the Resume page.
 * "ats" updates the ATS version; "humanized" updates the Professional one.
 */
export async function updateResumeText(
  version: "ats" | "humanized",
  text: string
): Promise<{ ok: boolean; error?: string }> {
  const trimmed = text.trim().slice(0, 30000);
  if (trimmed.length < 40) {
    return { ok: false, error: "The resume text is too short to save." };
  }

  if (await isDemo()) {
    const { parsed_json, ats_text } = await getDemoResume();
    const parsed = parsed_json as ParsedResume;
    return saveDemoResume(
      version === "ats"
        ? { parsed, atsText: trimmed }
        : { parsed: { ...parsed, humanized_text: trimmed }, atsText: ats_text }
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in again." };

  const { data: resume } = await supabase
    .from("resumes")
    .select("id, parsed_json")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!resume) return { ok: false, error: "No active resume found." };

  const patch =
    version === "ats"
      ? { ats_text: trimmed }
      : {
          parsed_json: {
            ...((resume.parsed_json as ParsedResume | null) ?? {}),
            humanized_text: trimmed,
          },
        };

  const { error } = await supabase
    .from("resumes")
    .update(patch)
    .eq("id", resume.id)
    .eq("user_id", user.id);

  if (error) return { ok: false, error: "Failed to save your changes." };

  revalidatePath("/resume");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function buildResume(
  input: BuilderInput
): Promise<{ ok: boolean; error?: string }> {
  // Assemble the user's structured data (the source of truth).
  const parsed: ParsedResume = {
    name: clean(input.name) || undefined,
    email: clean(input.email) || undefined,
    phone: clean(input.phone) || undefined,
    location: clean(input.location) || undefined,
    links: cleanArr(input.links),
    summary: clean(input.summary) || undefined,
    skills: Array.from(
      new Set(cleanArr(input.skills).map((s) => s.toLowerCase()))
    ),
    experience: (input.experience ?? [])
      .map((e) => ({
        title: clean(e.title),
        company: clean(e.company),
        duration: clean(e.duration),
        highlights: cleanArr(e.highlights),
      }))
      .filter((e) => e.title || e.company || e.highlights.length),
    projects: (input.projects ?? [])
      .map((p) => ({
        name: clean(p.name),
        description: clean(p.description),
        tech: cleanArr(p.tech),
      }))
      .filter((p) => p.name || p.description),
    education: (input.education ?? [])
      .map((e) => ({
        degree: clean(e.degree),
        institution: clean(e.institution),
        year: clean(e.year),
      }))
      .filter((e) => e.degree || e.institution),
    role_title: clean(input.role_title) || "Software Engineer",
    experience_level: LEVELS.includes(input.experience_level as ExperienceLevel)
      ? (input.experience_level as ExperienceLevel)
      : "fresher",
  };

  if (parsed.skills.length === 0 && parsed.experience.length === 0) {
    return {
      ok: false,
      error: "Add at least your skills or one experience entry.",
    };
  }

  if (await isDemo()) return saveDemoResume({ parsed, atsText: null });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in again." };

  // Produce polished prose. Prefer AI; fall back to deterministic builders so
  // this always works even without a Groq key. We keep the user's structured
  // data as-is and only adopt the AI's rewritten text.
  let atsText = buildAtsText(parsed);
  let humanizedText = buildHumanizedText(parsed);
  try {
    const ai = await parseResumeText(atsText);
    if (ai.ats_text && ai.ats_text.length > 80) atsText = ai.ats_text;
    if (ai.parsed.humanized_text && ai.parsed.humanized_text.length > 80) {
      humanizedText = ai.parsed.humanized_text;
    }
    // The form promises an AI-drafted summary when it is left blank.
    if (!parsed.summary) parsed.summary = ai.parsed.summary;
  } catch {
    /* keep deterministic versions */
  }
  parsed.humanized_text = humanizedText;

  // Save the new resume first, then retire the previous ones — a failed
  // insert must never leave the user without an active resume.
  const { data: inserted, error } = await supabase
    .from("resumes")
    .insert({
      user_id: user.id,
      original_file_path: BUILDER_FILE_PATH,
      parsed_json: parsed,
      ats_text: atsText,
      is_active: true,
    })
    .select("id")
    .single();

  if (error) return { ok: false, error: "Failed to save your resume." };

  await supabase
    .from("resumes")
    .update({ is_active: false })
    .eq("user_id", user.id)
    .eq("is_active", true)
    .neq("id", inserted.id);

  revalidatePath("/resume");
  revalidatePath("/dashboard");
  return { ok: true };
}
