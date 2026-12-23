import {
  BUILDER_FILE_PATH,
  type ApplicationStatus,
  type ExperienceLevel,
  type Job,
  type ParsedResume,
  type Resume,
} from "@/lib/types";

// Everything here is invented: the person, the companies and the listings.

const DAY_MS = 86_400_000;

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * DAY_MS);
}

const DEMO_USER_ID = "demo-user";

export const DEMO_PROFILE = {
  email: "demo@example.com",
  fullName: "Demo visitor",
};

export const DEMO_RESUME: ParsedResume = {
  name: "Aarav Sharma",
  email: "aarav.sharma@example.com",
  phone: "+91 90000 00000",
  location: "Hyderabad, India",
  links: ["https://example.com/aarav"],
  summary:
    "Final-year computer science student who builds full stack web apps with React and Node.js. Completed one internship and three projects, and is looking for a first developer role.",
  skills: [
    "javascript",
    "typescript",
    "react",
    "node.js",
    "express",
    "sql",
    "mongodb",
    "rest api",
    "html",
    "css",
    "git",
    "python",
  ],
  experience: [
    {
      title: "Web Development Intern",
      company: "Sample Labs",
      duration: "Jan 2026 – Jun 2026",
      highlights: [
        "Built 12 reusable React components used across 3 internal dashboards",
        "Reduced dashboard load time by 35% by paginating a slow REST API",
        "Wrote 40+ unit tests that caught regressions before each release",
      ],
    },
  ],
  projects: [
    {
      name: "Campus Event Planner",
      description:
        "Event sign-up app with role-based access, used by 200+ students in one semester.",
      tech: ["react", "node.js", "mongodb"],
    },
    {
      name: "Expense Splitter",
      description:
        "Splits shared bills and shows who owes whom, with CSV export.",
      tech: ["typescript", "react", "sql"],
    },
    {
      name: "Attendance Insights",
      description:
        "Python scripts that turn attendance sheets into weekly summary charts.",
      tech: ["python", "sql"],
    },
  ],
  education: [
    {
      degree: "B.Tech, Computer Science",
      institution: "Example Institute of Technology",
      year: "2027",
    },
  ],
  role_title: "Full Stack Developer",
  experience_level: "fresher",
};

/** Wraps resume content in the row shape the database would return. */
export function demoResumeRow(
  parsed: ParsedResume,
  atsText: string | null
): Resume {
  return {
    id: "demo-resume",
    user_id: DEMO_USER_ID,
    original_file_path: BUILDER_FILE_PATH,
    parsed_json: parsed,
    ats_text: atsText,
    created_at: daysAgo(3).toISOString(),
    is_active: true,
  };
}

type JobSeed = [
  title: string,
  company: string,
  location: string,
  role: string,
  level: ExperienceLevel,
  postedDaysAgo: number,
  skills: string[],
  description: string,
];

const JOB_SEEDS: JobSeed[] = [
  ["Full Stack Developer (Fresher)", "Bluepeak Software", "Hyderabad, India", "Full Stack Developer", "fresher", 0, ["javascript", "react", "node.js", "sql", "rest api", "git"], "Build customer dashboards end to end with React and Node.js."],
  ["Junior Full Stack Engineer", "Kitepay Labs", "Bangalore, India", "Full Stack Developer", "junior", 2, ["typescript", "react", "node.js", "postgresql", "docker", "rest api"], "Ship payment features across a TypeScript stack."],
  ["MERN Stack Developer", "Orchard Digital", "Pune, India", "Full Stack Developer", "fresher", 1, ["mongodb", "express", "react", "node.js", "javascript", "aws"], "Walk-in interviews for freshers. Work on client web apps."],
  ["Frontend Developer", "Lumen Retail", "Bangalore, India", "Frontend Developer", "fresher", 1, ["javascript", "react", "typescript", "css", "html", "redux"], "Own product pages and keep them fast on low-end phones."],
  ["Junior Frontend Engineer", "Northwind Travel", "Remote, India", "Frontend Developer", "junior", 4, ["react", "next.js", "typescript", "tailwind", "jest"], "Improve booking flows used on mobile web."],
  ["Backend Developer (Node.js)", "Copperleaf Systems", "Remote, India", "Backend Developer", "fresher", 3, ["node.js", "express", "postgresql", "rest api", "docker", "redis"], "Design and maintain REST services for logistics partners."],
  ["Java Backend Engineer", "Granite Finance", "Chennai, India", "Backend Developer", "junior", 6, ["java", "spring boot", "sql", "microservices", "kafka"], "Build account and ledger services."],
  ["Data Analyst", "Marigold Foods", "Hyderabad, India", "Data Analyst", "fresher", 2, ["sql", "excel", "python", "power bi", "statistics"], "Turn order data into weekly reports. Walk-in drive on weekdays."],
  ["Associate Data Engineer", "Tidewater Analytics", "Bangalore, India", "Data Engineer", "junior", 5, ["python", "sql", "airflow", "etl", "aws"], "Maintain pipelines that feed the reporting warehouse."],
  ["Machine Learning Engineer", "Heron Health", "Hyderabad, India", "Machine Learning Engineer", "junior", 7, ["python", "pytorch", "machine learning", "docker", "sql"], "Train and monitor models for appointment planning."],
  ["Android Developer", "Pebble Mobility", "Pune, India", "Android Developer", "fresher", 4, ["kotlin", "android", "rest api", "git"], "Work on the rider app and its offline mode."],
  ["DevOps Engineer", "Cedar Cloud", "Remote, India", "DevOps Engineer", "mid", 8, ["aws", "terraform", "kubernetes", "docker", "python"], "Run build pipelines and production clusters."],
  ["QA Automation Engineer", "Quillstone Tech", "Chennai, India", "QA Engineer", "fresher", 3, ["selenium", "javascript", "git", "sql"], "Automate regression tests for a billing product."],
  ["Full Stack Intern", "Bluepeak Software", "Hyderabad, India", "Full Stack Developer", "fresher", 1, ["javascript", "react", "node.js", "mongodb", "git"], "Six-month internship pairing with a senior engineer."],
  ["Frontend Developer Intern", "Fernway Studio", "Remote, India", "Frontend Developer", "fresher", 0, ["html", "css", "javascript", "react", "figma"], "Turn designs into accessible React pages."],
  ["Data Science Intern", "Tidewater Analytics", "Bangalore, India", "Data Scientist", "fresher", 5, ["python", "pandas", "sql", "statistics", "machine learning"], "Support forecasting experiments and present the results."],
  ["Backend Trainee", "Copperleaf Systems", "Chennai, India", "Backend Developer", "fresher", 2, ["node.js", "javascript", "sql", "git", "docker"], "Structured training followed by a service team placement."],
  ["AI Engineer Intern (LLM)", "Heron Health", "Remote, India", "AI Engineer", "fresher", 3, ["python", "llm", "prompt engineering", "langchain", "rest api"], "Prototype retrieval features and evaluate prompts."],
];

/** Sample listings, dated relative to today so the board never looks stale. */
export function demoJobs(): Job[] {
  return JOB_SEEDS.map(
    ([title, company, location, role, level, posted, skills, description], i) => ({
      id: `demo-job-${i + 1}`,
      title,
      company,
      location,
      description,
      required_skills: skills,
      role_title: role,
      experience_level: level,
      source_url: null,
      posted_date: daysAgo(posted).toISOString().slice(0, 10),
    })
  ).sort((a, b) => b.posted_date.localeCompare(a.posted_date));
}

/** What a demo visitor has tracked. Jobs are referenced by id. */
export interface DemoApplication {
  jobId: string;
  status: ApplicationStatus;
  appliedDate: string | null;
  notes: string | null;
}

export function initialDemoApplications(): DemoApplication[] {
  const applied = (days: number) => daysAgo(days).toISOString();
  return [
    { jobId: "demo-job-4", status: "saved", appliedDate: null, notes: null },
    { jobId: "demo-job-15", status: "saved", appliedDate: null, notes: "Finish the portfolio link before applying." },
    { jobId: "demo-job-2", status: "applied", appliedDate: applied(1), notes: null },
    { jobId: "demo-job-14", status: "applied", appliedDate: applied(1), notes: null },
    { jobId: "demo-job-6", status: "interview", appliedDate: applied(3), notes: "Technical round on Friday. Revise REST and SQL joins." },
    { jobId: "demo-job-7", status: "rejected", appliedDate: applied(5), notes: null },
  ];
}
