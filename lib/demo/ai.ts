import type { InterviewPrep, InterviewQuestion, TailorResult } from "@/lib/ai";
import { categorize, getMatchedJobs } from "@/lib/matching";
import { formatSkill } from "@/lib/resume-format";
import type { Job, ParsedResume } from "@/lib/types";

// Stand-ins for the Groq calls, so an anonymous visitor can see what each AI
// tool returns without spending the project's API quota.

function list(items: string[]): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function skillFit(parsed: ParsedResume, job: Job) {
  const [match] = getMatchedJobs(parsed, [job], 1);
  return {
    matched: match.matchedSkills.map(formatSkill),
    missing: match.missingSkills.map(formatSkill),
  };
}

export function demoCoverLetter(parsed: ParsedResume, job: Job): string {
  const { matched, missing } = skillFit(parsed, job);
  const role = parsed.experience[0];
  const project = parsed.projects?.[0];

  const paragraphs = [
    "Dear Hiring Team,",
    `I am applying for the ${job.title} position at ${job.company}.` +
      (matched.length
        ? ` The role calls for ${list(matched.slice(0, 4))}, which I already use in my own work.`
        : ` My background is in ${list(parsed.skills.slice(0, 3).map(formatSkill))}, and I would like to bring it to your team.`),
    role &&
      `Most recently I worked as ${role.title}${role.company ? ` at ${role.company}` : ""}.` +
        (role.highlights.length
          ? ` Highlights from that work:\n${role.highlights.slice(0, 2).map((h) => `- ${h}`).join("\n")}`
          : ""),
    project &&
      `I also built ${project.name}. ${project.description}`,
    (missing.length
      ? `I am still learning ${list(missing.slice(0, 2))} and expect to pick it up quickly on the job. `
      : "") +
      "I would welcome the chance to talk about how I can help. Thank you for your time.",
    `Sincerely,\n${parsed.name ?? "Your name"}`,
  ];
  return paragraphs.filter(Boolean).join("\n\n");
}

export function demoTailoredResume(
  parsed: ParsedResume,
  atsText: string,
  job: Job
): TailorResult {
  const { matched, missing } = skillFit(parsed, job);
  const focus = [
    `TARGET ROLE\n${job.title}`,
    matched.length > 0 && `MOST RELEVANT SKILLS\n${matched.join(", ")}`,
  ].filter(Boolean);
  return {
    tailoredText: `${focus.join("\n\n")}\n\n${atsText}`,
    addedKeywords: matched,
    notes:
      "Moved the skills this job asks for to the top. " +
      (missing.length
        ? `Honest gaps to work on: ${list(missing)}.`
        : "Your resume already covers every listed skill."),
  };
}

const WEB_QUESTIONS: InterviewQuestion[] = [
  { question: "What happens between typing a URL and seeing the page?", tip: "Cover DNS, the HTTP request, the server response and rendering, one line each." },
  { question: "When would you use state, props or context in React?", tip: "Give one example of each from a project you built." },
  { question: "How does the event loop let Node.js handle many requests?", tip: "Explain non-blocking I/O, then say what CPU-heavy work does to it." },
  { question: "How would you design a REST API for a to-do app?", tip: "Name the resources, methods and status codes, then mention validation." },
  { question: "What is a database index, and when can it hurt?", tip: "Faster reads, slower writes. Mention checking the query plan." },
  { question: "A page got slow after a release. How do you investigate?", tip: "Measure first, compare with the previous release, then narrow it down." },
];

const DATA_QUESTIONS: InterviewQuestion[] = [
  { question: "What is the difference between WHERE and HAVING?", tip: "WHERE filters rows before grouping; HAVING filters the groups." },
  { question: "How do you handle missing values in a dataset?", tip: "Ask why they are missing before you drop or fill them." },
  { question: "Explain precision and recall with an example.", tip: "Pick a case where one clearly matters more, such as fraud alerts." },
  { question: "How would you detect that a model is overfitting?", tip: "Compare training and validation scores, then suggest two fixes." },
  { question: "Write a query for the second-highest salary.", tip: "Use DENSE_RANK or a subquery, and say how you treat ties." },
  { question: "How would you explain a surprising chart to a manager?", tip: "Lead with the decision it affects, then how sure you are." },
];

const BEHAVIORAL_QUESTIONS: InterviewQuestion[] = [
  { question: "Tell me about yourself.", tip: "Present, past, future, in under 90 seconds." },
  { question: "Describe a project that did not go to plan.", tip: "Spend most of the answer on what you changed and learned." },
  { question: "Tell me about a disagreement in a team.", tip: "Show that you listened, and finish with the outcome." },
  { question: "Why do you want this role?", tip: "Connect one thing the team does to something you have built." },
  { question: "Where do you want to be in three years?", tip: "Talk about skills you want to own, not job titles." },
];

export function demoInterviewPrep(role: string): InterviewPrep {
  const category = categorize({ title: role, role_title: "", required_skills: [] });
  const isData = category === "Data" || category === "AI / ML";
  return {
    technical: isData ? DATA_QUESTIONS : WEB_QUESTIONS,
    behavioral: BEHAVIORAL_QUESTIONS,
    tips: [
      "Prepare two projects you can explain at any depth.",
      "Think out loud on coding questions so the interviewer can follow.",
      "Say when you don't know, then explain how you would find out.",
      "Bring two questions about the team's work.",
    ],
  };
}
