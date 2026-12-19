import { describe, it, expect } from "vitest";
import { scoreCandidate, rankCandidates } from "../shared/scoring/scoring";
import type { JobInput, Profile, Candidate } from "../shared/types/schema";

// ─── JOB ───────────────────────────────────────────────────────────────────
const job: JobInput = {
  title: "Full Stack Software Engineer",
  department: "Engineering",
  location: "London, UK",
  employment: "Full-time",
  description: "Build and maintain scalable web applications using React, TypeScript and Node.js. Own features end-to-end from database design to frontend delivery.",
  requiredSkills: ["React", "TypeScript", "Node.js", "PostgreSQL", "REST APIs"],
  preferredSkills: ["Docker", "AWS", "GraphQL", "Redis"],
  minYears: 3,
  educationRequirement: "Bachelor degree in Computer Science or related field",
  technologies: ["React", "TypeScript", "Node.js", "PostgreSQL", "Express", "Docker"],
  requiredTasks: ["Build and maintain REST APIs", "Develop React frontend components", "Write unit and integration tests"],
  preferredTasks: ["Deploy applications to AWS", "Optimise database queries", "Code review and mentoring"],
  weights: { skills: 35, experience: 30, projects: 25, education: 10 },
  mandatory: [
    { id: "m1", type: "skill", value: "React" },
    { id: "m2", type: "skill", value: "TypeScript" },
    { id: "m3", type: "skill", value: "Node.js" },
    { id: "m4", type: "experience", value: 3 },
  ],
};

const SCORED_AT = "2024-06";

// ─── 10 CVs ────────────────────────────────────────────────────────────────

// CV1 — Sarah Chen: 5 yrs, all required + preferred skills, strong projects
const cv1: Profile = {
  schemaVersion: "1.0",
  name: "Sarah Chen",
  headline: "Senior Full Stack Engineer",
  skills: [
    { name: "React",       evidence: "Led the migration of the frontend to React, delivering 40% fewer bugs" },
    { name: "TypeScript",  evidence: "Migrated codebase to TypeScript, reducing production bugs by 40%" },
    { name: "Node.js",     evidence: "Built REST APIs using Node.js and Express serving 500,000 daily requests" },
    { name: "PostgreSQL",  evidence: "Optimised PostgreSQL queries reducing response time from 800ms to 120ms" },
    { name: "REST APIs",   evidence: "Built and maintained REST APIs using Node.js and Express" },
    { name: "Docker",      evidence: "Containerised the application using Docker for consistent deployment" },
    { name: "AWS",         evidence: "Deployed applications to AWS using EC2 and RDS" },
    { name: "GraphQL",     evidence: "Integrated GraphQL APIs with existing REST infrastructure" },
    { name: "Redis",       evidence: "Used Redis for caching frequently accessed metrics, reducing database load by 60%" },
  ],
  experience: [
    { company: "TechFlow Ltd",          start: "2021-03", end: null,      relevant: true,  evidence: "Built REST APIs using Node.js and Express serving 500,000 daily requests" },
    { company: "DataBridge Solutions",  start: "2020-01", end: "2021-02", relevant: true,  evidence: "Developed React components for a data visualisation platform" },
  ],
  education: { relation: "meets", qualification: "BSc Computer Science, University of Manchester, 2019", evidence: "BSc Computer Science — University of Manchester, 2019, First Class Honours" },
  projects: [
    {
      name: "E-Commerce Platform",
      technologies: ["React", "TypeScript", "Node.js", "PostgreSQL", "Docker"],
      technologyEvidence: "Built with React, TypeScript, Node.js, PostgreSQL and Docker",
      requiredTaskEvidence: "Developed REST APIs for product catalogue, cart and checkout. Built React frontend components",
      preferredTaskEvidence: "Containerised using Docker for deployment",
      roleEvidence: "Personally responsible for the full backend architecture and API design",
      detailEvidence: "Achieved 99.9% uptime over 6 months of production use",
      description: "Full-stack e-commerce platform",
    },
    {
      name: "Real-Time Dashboard",
      technologies: ["React", "TypeScript", "Node.js", "Redis"],
      technologyEvidence: "Built using React, TypeScript, Node.js and Redis",
      requiredTaskEvidence: "Developed React frontend components for real-time analytics. Built WebSocket server in Node.js",
      preferredTaskEvidence: "Used Redis for caching, reducing database load by 60%",
      roleEvidence: "Designed and implemented the WebSocket server in Node.js",
      detailEvidence: "Redis caching reduced database load by 60%",
      description: "Real-time analytics dashboard",
    },
  ],
  warnings: [],
};

// CV2 — James Okonkwo: 3 yrs, all required skills, no preferred, decent projects
const cv2: Profile = {
  schemaVersion: "1.0",
  name: "James Okonkwo",
  headline: "Full Stack Developer",
  skills: [
    { name: "React",      evidence: "Developed React frontend components for a healthcare booking platform" },
    { name: "TypeScript", evidence: "Maintained TypeScript codebase for appointment scheduling features" },
    { name: "Node.js",    evidence: "Built REST APIs using Node.js and Express for appointment scheduling" },
    { name: "PostgreSQL", evidence: "Worked with PostgreSQL to design schemas and write optimised queries" },
    { name: "REST APIs",  evidence: "Built and maintained REST APIs using Node.js and Express" },
  ],
  experience: [
    { company: "Nexus Digital", start: "2022-06", end: null,      relevant: true, evidence: "Developed React frontend components for a healthcare booking platform" },
    { company: "WebCraft Agency", start: "2021-07", end: "2022-05", relevant: true, evidence: "Built React components and assisted in developing Node.js backend services" },
  ],
  education: { relation: "meets", qualification: "BSc Software Engineering, University of Manchester, 2021", evidence: "BSc Software Engineering — University of Manchester, 2021, Upper Second Class Honours" },
  projects: [
    {
      name: "Task Management App",
      technologies: ["React", "TypeScript", "Node.js", "PostgreSQL", "Express"],
      technologyEvidence: "Built with React, TypeScript, Node.js, PostgreSQL and Express",
      requiredTaskEvidence: "Implemented REST APIs in Node.js for task CRUD operations. Built React components with drag-and-drop",
      preferredTaskEvidence: "Optimised PostgreSQL queries with proper indexing",
      roleEvidence: "Personally led the backend development and database design",
      detailEvidence: "Application handles 500 concurrent users without performance degradation",
      description: "Full-stack task management app",
    },
  ],
  warnings: [],
};

// CV3 — Priya Sharma: 4 yrs frontend only, missing Node.js evidence, no backend
const cv3: Profile = {
  schemaVersion: "1.0",
  name: "Priya Sharma",
  headline: "Frontend Developer",
  skills: [
    { name: "React",      evidence: "Built React frontend components for fintech dashboard and e-learning platform" },
    { name: "TypeScript", evidence: "Migrated legacy JavaScript codebase to TypeScript, improving IDE support" },
    { name: "REST APIs",  evidence: "Consumed REST APIs built by backend team to display dynamic data" },
  ],
  experience: [
    { company: "BrightUI Studio", start: "2021-09", end: null,      relevant: true,  evidence: "Built React frontend components for three major client products" },
    { company: "PixelCraft",      start: "2020-08", end: "2021-08", relevant: false, evidence: "Developed React components for marketing websites" },
  ],
  education: { relation: "meets", qualification: "BSc Computer Science, Aston University, 2020", evidence: "BSc Computer Science — Aston University, 2020, Upper Second Class Honours" },
  projects: [
    {
      name: "Fintech Dashboard",
      technologies: ["React", "TypeScript"],
      technologyEvidence: "Built in React and TypeScript",
      requiredTaskEvidence: "Developed React frontend components for personal finance tracking",
      preferredTaskEvidence: "",
      roleEvidence: "Personally responsible for all UI design and frontend implementation",
      detailEvidence: "Reduced initial load time by 35% through code splitting and lazy loading",
      description: "Personal finance tracking dashboard",
    },
  ],
  warnings: [],
};

// CV4 — Alex Rodriguez: 6 yrs backend, all required skills + preferred, deep experience
const cv4: Profile = {
  schemaVersion: "1.0",
  name: "Alex Rodriguez",
  headline: "Senior Backend Engineer",
  skills: [
    { name: "React",      evidence: "Broadened into React for internal tooling dashboards alongside Node.js work" },
    { name: "TypeScript", evidence: "Built REST APIs in Node.js and TypeScript handling 2 million daily requests" },
    { name: "Node.js",    evidence: "Built REST APIs in Node.js and TypeScript handling 2 million daily requests" },
    { name: "PostgreSQL", evidence: "Optimised PostgreSQL queries and indexes reducing p95 latency from 400ms to 45ms" },
    { name: "REST APIs",  evidence: "Built and maintained REST APIs in Node.js and TypeScript" },
    { name: "Docker",     evidence: "Containerised all services using Docker and managed deployments via CI/CD pipelines" },
    { name: "AWS",        evidence: "Deployed applications to AWS using ECS, RDS, and ElastiCache" },
    { name: "Redis",      evidence: "Used Redis for session management and rate limiting" },
  ],
  experience: [
    { company: "CloudStack Systems", start: "2021-01", end: null,      relevant: true, evidence: "Built REST APIs in Node.js and TypeScript handling 2 million daily requests" },
    { company: "DataSync Ltd",       start: "2019-04", end: "2020-12", relevant: true, evidence: "Developed Node.js microservices for a financial data aggregation platform" },
    { company: "StartApp",           start: "2018-06", end: "2019-03", relevant: true, evidence: "Built REST APIs in Node.js for a startup SaaS product" },
  ],
  education: { relation: "meets", qualification: "BSc Computer Science, University of Edinburgh, 2018", evidence: "BSc Computer Science — University of Edinburgh, 2018, First Class Honours" },
  projects: [
    {
      name: "API Gateway",
      technologies: ["Node.js", "TypeScript", "PostgreSQL", "Docker", "Express"],
      technologyEvidence: "Built in Node.js, TypeScript, PostgreSQL, Docker and Express",
      requiredTaskEvidence: "Built REST APIs that route and authenticate requests across 12 microservices. Wrote unit and integration tests for all services",
      preferredTaskEvidence: "Deployed to AWS using ECS with auto-scaling. Code review and mentoring of junior engineers",
      roleEvidence: "Personally designed and implemented the full routing and authentication layer",
      detailEvidence: "System processes 50,000 requests per minute with 99.95% availability",
      description: "Production API gateway",
    },
  ],
  warnings: [],
};

// CV5 — Emily Watson: 1 yr experience, junior, good project, all required skills
const cv5: Profile = {
  schemaVersion: "1.0",
  name: "Emily Watson",
  headline: "Graduate Software Developer",
  skills: [
    { name: "React",      evidence: "Developed React frontend components for an internal HR management tool" },
    { name: "TypeScript", evidence: "Built React and TypeScript frontend with drag-and-drop scheduling" },
    { name: "Node.js",    evidence: "Developed REST APIs in Node.js for creating and updating timetable entries" },
    { name: "PostgreSQL", evidence: "Used PostgreSQL for persistent storage in timetable management application" },
    { name: "REST APIs",  evidence: "Implemented REST APIs in Node.js for creating, reading, updating and deleting timetable entries" },
  ],
  experience: [
    { company: "StartTech London",       start: "2023-09", end: null,      relevant: true, evidence: "Developed React frontend components for an internal HR management tool" },
    { company: "ByteWorks (Internship)", start: "2023-06", end: "2023-08", relevant: true, evidence: "Built a small React dashboard for visualising API usage metrics" },
  ],
  education: { relation: "meets", qualification: "BSc Computer Science, Kings College London, 2023", evidence: "BSc Computer Science — King's College London, 2023, First Class Honours" },
  projects: [
    {
      name: "Student Timetable App",
      technologies: ["React", "TypeScript", "Node.js", "PostgreSQL"],
      technologyEvidence: "Built with React, TypeScript, Node.js and PostgreSQL",
      requiredTaskEvidence: "Developed REST APIs in Node.js for timetable CRUD. Built React and TypeScript frontend",
      preferredTaskEvidence: "",
      roleEvidence: "Personally designed and implemented the entire application end-to-end",
      detailEvidence: "Received first class marks for software quality and documentation",
      description: "Full-stack timetable app — final year project",
    },
  ],
  warnings: [],
};

// CV6 — Marcus Lee: 2 yrs experience, missing PostgreSQL, strong React/TS
const cv6: Profile = {
  schemaVersion: "1.0",
  name: "Marcus Lee",
  headline: "Frontend-Leaning Full Stack Developer",
  skills: [
    { name: "React",      evidence: "Built React components for a SaaS product used by 10,000 customers" },
    { name: "TypeScript", evidence: "Wrote all frontend code in TypeScript across two production applications" },
    { name: "Node.js",    evidence: "Developed Node.js REST APIs for user management and billing features" },
    { name: "REST APIs",  evidence: "Built and consumed REST APIs for user management and billing" },
  ],
  experience: [
    { company: "SaaSCo", start: "2022-08", end: null,      relevant: true, evidence: "Built React components and Node.js REST APIs for a SaaS product" },
    { company: "Freelance", start: "2022-01", end: "2022-07", relevant: false, evidence: "Freelance web development projects for small businesses" },
  ],
  education: { relation: "related", qualification: "BSc Information Technology, 2022", evidence: "BSc Information Technology — City University, 2022" },
  projects: [
    {
      name: "SaaS Billing Portal",
      technologies: ["React", "TypeScript", "Node.js", "Express"],
      technologyEvidence: "Built with React, TypeScript, Node.js and Express",
      requiredTaskEvidence: "Developed React frontend components for billing portal. Built REST APIs in Node.js for subscription management",
      preferredTaskEvidence: "",
      roleEvidence: "Led the frontend development of the billing portal end-to-end",
      detailEvidence: "Reduced billing support tickets by 30% after launch",
      description: "SaaS billing and subscription portal",
    },
  ],
  warnings: [],
};

// CV7 — Nina Patel: 7 yrs experience, all skills, senior lead
const cv7: Profile = {
  schemaVersion: "1.0",
  name: "Nina Patel",
  headline: "Principal Full Stack Engineer",
  skills: [
    { name: "React",      evidence: "Led React architecture across four product teams at FinServe Ltd" },
    { name: "TypeScript", evidence: "Established TypeScript standards and enforced them via custom ESLint rules" },
    { name: "Node.js",    evidence: "Designed Node.js microservices handling 10 million monthly API requests" },
    { name: "PostgreSQL", evidence: "Designed PostgreSQL schemas for multi-tenant SaaS platform serving 200 clients" },
    { name: "REST APIs",  evidence: "Designed and maintained REST APIs consumed by web and mobile clients" },
    { name: "Docker",     evidence: "Standardised Docker-based local development environments across all teams" },
    { name: "AWS",        evidence: "Architected AWS infrastructure using EKS, RDS Aurora and CloudFront" },
    { name: "GraphQL",    evidence: "Introduced GraphQL federation layer reducing over-fetching by 45%" },
    { name: "Redis",      evidence: "Implemented Redis cluster for distributed session management and pub/sub messaging" },
  ],
  experience: [
    { company: "FinServe Ltd",    start: "2020-02", end: null,      relevant: true, evidence: "Led React architecture and designed Node.js microservices" },
    { company: "BuildCo",         start: "2018-04", end: "2020-01", relevant: true, evidence: "Full stack development using React, Node.js and PostgreSQL" },
    { company: "DevAgency",       start: "2017-01", end: "2018-03", relevant: true, evidence: "Built REST APIs and React frontends for agency clients" },
  ],
  education: { relation: "meets", qualification: "MEng Computer Science, Imperial College London, 2016", evidence: "MEng Computer Science — Imperial College London, 2016, Distinction" },
  projects: [
    {
      name: "Multi-Tenant SaaS Platform",
      technologies: ["React", "TypeScript", "Node.js", "PostgreSQL", "Docker", "Express"],
      technologyEvidence: "Built with React, TypeScript, Node.js, PostgreSQL, Docker and Express",
      requiredTaskEvidence: "Designed REST APIs consumed by web and mobile clients. Developed React frontend components. Wrote unit and integration tests for all microservices",
      preferredTaskEvidence: "Deployed to AWS using EKS. Optimised PostgreSQL queries for multi-tenant isolation. Code review and mentoring across four product teams",
      roleEvidence: "Led end-to-end architecture and delivery of the platform",
      detailEvidence: "Platform serves 200 enterprise clients with 99.99% SLA compliance",
      description: "Enterprise multi-tenant SaaS platform",
    },
  ],
  warnings: [],
};

// CV8 — Tom Baker: 4 yrs, all required skills but no projects with evidence
const cv8: Profile = {
  schemaVersion: "1.0",
  name: "Tom Baker",
  headline: "Full Stack Developer",
  skills: [
    { name: "React",      evidence: "Developed React components for internal tooling at HealthCo" },
    { name: "TypeScript", evidence: "Wrote TypeScript across all frontend and backend services at HealthCo" },
    { name: "Node.js",    evidence: "Built Node.js REST APIs for patient data management at HealthCo" },
    { name: "PostgreSQL", evidence: "Maintained PostgreSQL databases for patient records system" },
    { name: "REST APIs",  evidence: "Built and maintained REST APIs for patient data management" },
  ],
  experience: [
    { company: "HealthCo", start: "2020-05", end: null, relevant: true, evidence: "Developed React components and Node.js REST APIs for patient data management" },
  ],
  education: { relation: "meets", qualification: "BSc Computer Science, Leeds, 2020", evidence: "BSc Computer Science — University of Leeds, 2020" },
  projects: [],
  warnings: [],
};

// CV9 — Zara Ahmed: 3 yrs, missing TypeScript evidence, needs review
const cv9: Profile = {
  schemaVersion: "1.0",
  name: "Zara Ahmed",
  headline: "Software Developer",
  skills: [
    { name: "React",      evidence: "Built React dashboards for logistics tracking at FreightCo" },
    { name: "Node.js",    evidence: "Developed Node.js REST APIs for shipment tracking at FreightCo" },
    { name: "PostgreSQL", evidence: "Designed PostgreSQL schemas for shipment and route data at FreightCo" },
    { name: "REST APIs",  evidence: "Built REST APIs for shipment tracking and notifications" },
  ],
  experience: [
    { company: "FreightCo", start: "2021-03", end: null, relevant: true, evidence: "Built React dashboards and Node.js REST APIs for logistics tracking" },
  ],
  education: { relation: "meets", qualification: "BSc Software Engineering, Sheffield, 2021", evidence: "BSc Software Engineering — University of Sheffield, 2021" },
  projects: [
    {
      name: "Logistics Tracker",
      technologies: ["React", "Node.js", "PostgreSQL", "Express"],
      technologyEvidence: "Built with React, Node.js, PostgreSQL and Express",
      requiredTaskEvidence: "Developed React dashboard components. Built REST APIs in Node.js for shipment tracking",
      preferredTaskEvidence: "Optimised PostgreSQL queries for route calculation, reducing query time by 50%",
      roleEvidence: "Sole developer responsible for the full application",
      detailEvidence: "System tracks 10,000 live shipments with sub-second query response",
      description: "Real-time logistics tracking platform",
    },
  ],
  warnings: [],
};

// CV10 — David Kim: 8 yrs, all skills + preferred, most experienced candidate
const cv10: Profile = {
  schemaVersion: "1.0",
  name: "David Kim",
  headline: "Staff Engineer",
  skills: [
    { name: "React",      evidence: "Architected React micro-frontend system adopted by six product teams at ScaleUp" },
    { name: "TypeScript", evidence: "Introduced TypeScript across the entire ScaleUp engineering organisation" },
    { name: "Node.js",    evidence: "Designed distributed Node.js services processing 50 million events per day" },
    { name: "PostgreSQL", evidence: "Designed PostgreSQL sharding strategy supporting 500GB of time-series data" },
    { name: "REST APIs",  evidence: "Defined REST API standards adopted organisation-wide at ScaleUp" },
    { name: "Docker",     evidence: "Led migration from VMs to Docker containers across all production services" },
    { name: "AWS",        evidence: "Architected multi-region AWS deployment using EKS, Aurora and Route53" },
    { name: "GraphQL",    evidence: "Designed GraphQL federation gateway replacing 40 individual REST endpoints" },
    { name: "Redis",      evidence: "Designed Redis cluster with 99.99% availability for real-time event streaming" },
  ],
  experience: [
    { company: "ScaleUp Inc",   start: "2019-01", end: null,      relevant: true, evidence: "Architected React micro-frontend system and distributed Node.js services" },
    { company: "TechCorp",      start: "2016-06", end: "2018-12", relevant: true, evidence: "Full stack development with React, Node.js and PostgreSQL" },
    { company: "StartupXYZ",    start: "2015-09", end: "2016-05", relevant: true, evidence: "Built React frontends and Node.js REST APIs at an early-stage startup" },
  ],
  education: { relation: "meets", qualification: "MEng Software Engineering, UCL, 2015", evidence: "MEng Software Engineering — University College London, 2015, First Class" },
  projects: [
    {
      name: "Micro-Frontend Platform",
      technologies: ["React", "TypeScript", "Node.js", "PostgreSQL", "Docker", "Express"],
      technologyEvidence: "Built with React, TypeScript, Node.js, PostgreSQL, Docker and Express",
      requiredTaskEvidence: "Architected REST APIs adopted organisation-wide. Developed React micro-frontend components for six product teams. Wrote unit and integration tests for all platform services",
      preferredTaskEvidence: "Deployed multi-region to AWS using EKS. Optimised PostgreSQL sharding for 500GB dataset. Led organisation-wide code review standards and mentoring programme",
      roleEvidence: "Sole architect and technical lead for the platform initiative",
      detailEvidence: "Platform reduced frontend deployment time from 2 weeks to 4 hours across all product teams",
      description: "Organisation-wide micro-frontend deployment platform",
    },
  ],
  warnings: [],
};

// ─── HELPERS ───────────────────────────────────────────────────────────────
const profiles = [cv1, cv2, cv3, cv4, cv5, cv6, cv7, cv8, cv9, cv10];
const names    = ["Sarah Chen","James Okonkwo","Priya Sharma","Alex Rodriguez",
                  "Emily Watson","Marcus Lee","Nina Patel","Tom Baker","Zara Ahmed","David Kim"];

function makeCandidates(scores: ReturnType<typeof scoreCandidate>[]): Candidate[] {
  return scores.map((score, i) => ({
    id: `cand-${i + 1}`,
    job_id: "job-1",
    owner_id: "owner-1",
    filename: `cv${i + 1}.docx`,
    storage_path: `owner-1/job-1/cand-${i + 1}.docx`,
    status: "Scored" as const,
    eligibility: score.eligibility,
    profile: profiles[i],
    score,
    source_text: null,
    error: null,
    review_status: "Unreviewed" as const,
    created_at: `${SCORED_AT}-01T00:00:00Z`,
    updated_at: `${SCORED_AT}-01T00:00:00Z`,
    rank: null,
  }));
}

// ─── TESTS ─────────────────────────────────────────────────────────────────
describe("Scoring — 10 CVs against Full Stack Engineer job", () => {

  it("scores all 10 CVs without throwing", () => {
    for (let i = 0; i < profiles.length; i++) {
      expect(() => scoreCandidate(job, profiles[i], SCORED_AT)).not.toThrow();
    }
  });

  it("DETERMINISM — scoring same CV twice gives identical result", () => {
    for (let i = 0; i < profiles.length; i++) {
      const run1 = scoreCandidate(job, profiles[i], SCORED_AT);
      const run2 = scoreCandidate(job, profiles[i], SCORED_AT);
      expect(run1).toEqual(run2);
    }
  });

  it("DETERMINISM — scoring same CV 10 times gives same result every time", () => {
    for (let i = 0; i < profiles.length; i++) {
      const results = Array.from({ length: 10 }, () => scoreCandidate(job, profiles[i], SCORED_AT));
      for (let r = 1; r < results.length; r++) {
        expect(results[r].final).toBe(results[0].final);
        expect(results[r].components).toEqual(results[0].components);
        expect(results[r].eligibility).toBe(results[0].eligibility);
        expect(results[r].mandatory.map(m => m.status)).toEqual(results[0].mandatory.map(m => m.status));
      }
    }
  });

  it("scores are in valid range 0-100", () => {
    for (const p of profiles) {
      const s = scoreCandidate(job, p, SCORED_AT);
      expect(s.final).toBeGreaterThanOrEqual(0);
      expect(s.final).toBeLessThanOrEqual(100);
      expect(s.components.skills).toBeGreaterThanOrEqual(0);
      expect(s.components.experience).toBeGreaterThanOrEqual(0);
      expect(s.components.projects).toBeGreaterThanOrEqual(0);
      expect(s.components.education).toBeGreaterThanOrEqual(0);
    }
  });

  it("more experienced candidates score higher than less experienced", () => {
    const nina  = scoreCandidate(job, cv7,  SCORED_AT); // 7 yrs
    const emily = scoreCandidate(job, cv5,  SCORED_AT); // 1 yr
    expect(nina.components.experience).toBeGreaterThan(emily.components.experience);
  });

  it("candidates with all required skills score higher on skills than those missing skills", () => {
    const sarah = scoreCandidate(job, cv1, SCORED_AT); // all 5 required skills
    const priya = scoreCandidate(job, cv3, SCORED_AT); // only 3 required skills
    expect(sarah.components.skills).toBeGreaterThan(priya.components.skills);
  });

  it("candidate missing TypeScript is marked unknown on mandatory skill", () => {
    const zara = scoreCandidate(job, cv9, SCORED_AT);
    const ts = zara.mandatory.find(m => m.label === "TypeScript");
    expect(ts?.status).toBe("unknown");
  });

  it("candidate with no projects scores 0 on projects component", () => {
    const tom = scoreCandidate(job, cv8, SCORED_AT);
    expect(tom.components.projects).toBe(0);
  });

  it("eligibility logic — all mandatory met = Eligible", () => {
    const sarah = scoreCandidate(job, cv1, SCORED_AT);
    expect(sarah.eligibility).toBe("Eligible");
  });

  it("eligibility logic — missing mandatory skill = Needs Review (unknown, not conclusive fail)", () => {
    const zara = scoreCandidate(job, cv9, SCORED_AT); // missing TypeScript
    expect(zara.eligibility).toBe("Needs Review");
  });

  it("experience under minimum fails mandatory experience check", () => {
    const emily = scoreCandidate(job, cv5, SCORED_AT); // ~1 yr
    const exp = emily.mandatory.find(m => m.id === "m4");
    expect(exp?.status).toBe("not_met");
    expect(emily.eligibility).toBe("Not Eligible");
  });

  it("ranking puts highest scorer first", () => {
    const scores = profiles.map(p => scoreCandidate(job, p, SCORED_AT));
    const candidates = makeCandidates(scores);
    const ranked = rankCandidates(candidates);
    const eligible = ranked.filter(c => c.rank !== null && c.rank !== undefined);
    for (let i = 1; i < eligible.length; i++) {
      expect(eligible[i - 1].score!.final).toBeGreaterThanOrEqual(eligible[i].score!.final);
    }
  });

  it("prints full scorecard for all 10 candidates", () => {
    const scores = profiles.map(p => scoreCandidate(job, p, SCORED_AT));
    const candidates = makeCandidates(scores);
    const ranked = rankCandidates(candidates);

    console.log("\n═══════════════════════════════════════════════════════════");
    console.log("  SHORTLIST — Full Stack Engineer — Scoring Results");
    console.log("═══════════════════════════════════════════════════════════");
    console.log(
      `${"Rank".padEnd(5)} ${"Name".padEnd(20)} ${"Final".padEnd(7)} ${"Skills".padEnd(8)} ${"Exp".padEnd(6)} ${"Proj".padEnd(7)} ${"Edu".padEnd(6)} Eligibility`
    );
    console.log("─".repeat(80));

    for (const c of ranked) {
      const s = c.score!;
      const rank = c.rank ? `#${c.rank}` : "–";
      console.log(
        `${rank.padEnd(5)} ${c.filename.replace(/cv\d+-|\.docx/g,"").replace(/-/g," ").padEnd(20)} ` +
        `${String(s.final).padEnd(7)} ${String(s.components.skills).padEnd(8)} ` +
        `${String(s.components.experience).padEnd(6)} ${String(s.components.projects).padEnd(7)} ` +
        `${String(s.components.education).padEnd(6)} ${s.eligibility}`
      );
    }

    console.log("─".repeat(80));
    console.log("\nDetailed breakdown:");
    for (let i = 0; i < scores.length; i++) {
      const s = scores[i];
      console.log(`\n${names[i]}: final=${s.final} | ${s.eligibility}`);
      console.log(`  Skills: ${s.components.skills} (matched: ${s.matchedSkills.join(", ") || "none"} | missing: ${s.missingSkills.join(", ") || "none"})`);
      console.log(`  Experience: ${s.components.experience} (${s.relevantYears} yrs)`);
      console.log(`  Projects: ${s.components.projects}`);
      console.log(`  Education: ${s.components.education}`);
      console.log(`  Mandatory: ${s.mandatory.map(m => `${m.label}=${m.status}`).join(" | ")}`);
    }
    console.log("");
  });
});
