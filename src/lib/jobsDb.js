import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(process.cwd(), "jobs.db");
const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    company TEXT NOT NULL,
    location TEXT,
    start_term TEXT,
    skills TEXT,
    apply_url TEXT,
    match_score INTEGER DEFAULT 0,
    is_saved INTEGER DEFAULT 0,
    is_applied INTEGER DEFAULT 0
  )
`);

const columns = db.prepare("PRAGMA table_info(jobs)").all();
if (!columns.some((col) => col.name === "start_term")) {
  db.exec("ALTER TABLE jobs ADD COLUMN start_term TEXT");
}
if (!columns.some((col) => col.name === "apply_url")) {
  db.exec("ALTER TABLE jobs ADD COLUMN apply_url TEXT");
}
if (!columns.some((col) => col.name === "is_saved")) {
  db.exec("ALTER TABLE jobs ADD COLUMN is_saved INTEGER DEFAULT 0");
}
if (!columns.some((col) => col.name === "is_applied")) {
  db.exec("ALTER TABLE jobs ADD COLUMN is_applied INTEGER DEFAULT 0");
}

const DEFAULT_MATCH_SKILLS = [
  "python",
  "java",
  "sql",
  "javascript",
  "react",
  "git",
  "matlab",
  "django",
  "html",
];

function calculateMatchScore(jobSkillsText, trackedSkills = DEFAULT_MATCH_SKILLS) {
  const lower = (jobSkillsText || "").toLowerCase();
  const activeSkills =
    Array.isArray(trackedSkills) && trackedSkills.length > 0
      ? trackedSkills
      : DEFAULT_MATCH_SKILLS;
  const matched = activeSkills.filter((skill) => lower.includes(skill));
  return Math.round((matched.length / activeSkills.length) * 100);
}

const COMPANY_PORTALS = {
  "Johnson & Johnson":
    "https://www.careers.jnj.com/en/jobs/r-096743/software-engineering-co-op-summer-2027/",
  Medpace: "https://talent.medpace.com/jobs/12922?lang=en-us",
  TQL: "https://careers.tql.com/en_US/TQLexternalcareers/SearchJobs/?jobId=14666&jobRecordsPerPage=6&jobOffset=132",
  "Great American Insurance Group":
    "https://gaig.wd1.myworkdayjobs.com/en-US/GAIG_External/job/Data-Engineering-Intern---Summer-2027_R9794",
  "The Cincinnati Insurance Companies":
    "https://www.cinfin.com/cincinnati-insurance-careers/student-internship",
  Honda: "https://www.honda.com/careers",
  "Cardinal Health": "https://jobs.cardinalhealth.com",
  "84.51°": "https://www.8451.com/careers/early-career-paths/",
  "GE Aerospace": "https://careers.geaerospace.com/global/en/us-internships",
  Paycor: "https://careers.paychex.com/early-careers",
  "Kroger Technology & Digital": "https://jobs.kroger.com",
  "Fifth Third Bank":
    "https://www.53.com/content/fifth-third/en/careers/early-careers.html",
  Cintas: "https://jobs.cintas.com/locations/mason-oh/jobs/",
  "Western & Southern Financial Group":
    "https://www.westernsouthern.com/careers",
  "Procter & Gamble": "https://www.pgcareers.com",
  Emerson: "https://www.emerson.com/en-us/careers",
  "E.W. Scripps": "https://scripps.com/careers/",
  Dunnhumby: "https://www.dunnhumby.com/careers/",
  Altafiber: "https://www.altafiber.com/careers",
  TriHealth: "https://www.trihealth.com/careers",
  Nationwide: "https://www.nationwide.com/about-us/careers/",
  "JPMorgan Chase": "https://careers.jpmorgan.com",
  "AEP (American Electric Power)": "https://www.aep.com/careers",
  CoverMyMeds: "https://www.covermymeds.com/main/careers/",
  "U.S. Bank": "https://www.usbank.com/careers.html",
  "Mercy Health": "https://jobs.mercy.com",
  "Ethicon / J&J MedTech": "https://www.careers.jnj.com",
  Luxottica: "https://jobs.essilorluxottica.com",
};

function sanitizeUrl(rawUrl, fallbackCompany = "") {
  const trimmed = (rawUrl || "").trim();
  if (trimmed && !/google\.com\/search/i.test(trimmed)) {
    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }
    return "https://" + trimmed;
  }
  if (fallbackCompany && COMPANY_PORTALS[fallbackCompany]) {
    return COMPANY_PORTALS[fallbackCompany];
  }
  return "https://www.careers.jnj.com";
}

const featuredJobs = [
  {
    title: "Software Engineering Co-Op (Summer 2027)",
    company: "Johnson & Johnson",
    location: "Cincinnati, OH",
    start_term: "May 2027 (Summer 2027)",
    skills: "Python, C++, Git, Software Testing, Server Management",
    apply_url:
      "https://www.careers.jnj.com/en/jobs/r-096743/software-engineering-co-op-summer-2027/",
  },
  {
    title: "Software Development Co-Op (Spring 2027)",
    company: "Medpace",
    location: "Cincinnati, OH",
    start_term: "Spring 2027",
    skills: "Java, SQL, Python, Git, Unit Testing, REST APIs",
    apply_url: "https://talent.medpace.com/jobs/12922?lang=en-us",
  },
  {
    title: "Software Development Intern (Summer 2027)",
    company: "TQL",
    location: "Cincinnati, OH",
    start_term: "Summer 2027",
    skills: "JavaScript, HTML, SQL, Git, Software Testing",
    apply_url:
      "https://careers.tql.com/en_US/TQLexternalcareers/SearchJobs/?jobId=14666&jobRecordsPerPage=6&jobOffset=132",
  },
  {
    title: "Data Engineering Intern – Summer 2027",
    company: "Great American Insurance Group",
    location: "Cincinnati, OH (Hybrid)",
    start_term: "Summer 2027",
    skills: "Python, SQL, Git, Server Management, Data Pipelines",
    apply_url:
      "https://gaig.wd1.myworkdayjobs.com/en-US/GAIG_External/job/Data-Engineering-Intern---Summer-2027_R9794",
  },
];

const companies = [
  { name: "The Cincinnati Insurance Companies", loc: "Fairfield, OH (Hybrid)" },
  { name: "Honda", loc: "Marysville, OH" },
  { name: "Cardinal Health", loc: "Dublin, OH (Hybrid)" },
  { name: "84.51°", loc: "Cincinnati, OH (Hybrid)" },
  { name: "GE Aerospace", loc: "Evendale, OH" },
  { name: "Paycor", loc: "Cincinnati, OH (Hybrid)" },
  { name: "Kroger Technology & Digital", loc: "Cincinnati, OH (Hybrid)" },
  { name: "Fifth Third Bank", loc: "Cincinnati, OH" },
  { name: "Cintas", loc: "Mason, OH (Hybrid)" },
  { name: "Western & Southern Financial Group", loc: "Cincinnati, OH" },
  { name: "Procter & Gamble", loc: "Mason, OH" },
  { name: "Emerson", loc: "Milford, OH" },
  { name: "E.W. Scripps", loc: "Cincinnati, OH (Hybrid)" },
  { name: "Dunnhumby", loc: "Cincinnati, OH (Hybrid)" },
  { name: "Altafiber", loc: "Cincinnati, OH" },
  { name: "TriHealth", loc: "Cincinnati, OH" },
  { name: "Nationwide", loc: "Columbus, OH (Hybrid)" },
  { name: "JPMorgan Chase", loc: "Columbus, OH" },
  { name: "AEP (American Electric Power)", loc: "Columbus, OH" },
  { name: "CoverMyMeds", loc: "Columbus, OH (Hybrid)" },
  { name: "U.S. Bank", loc: "Cincinnati, OH" },
  { name: "Mercy Health", loc: "Cincinnati, OH" },
  { name: "Ethicon / J&J MedTech", loc: "Cincinnati, OH" },
  { name: "Luxottica", loc: "Mason, OH (Hybrid)" },
];

const roleTracks = [
  {
    title: "Software Quality & Testing Co-op",
    term: "Starts Aug 2027",
    skills: "Java, Python, Git, Software Testing, Test Automation",
  },
  {
    title: "Server & Infrastructure Operations Intern",
    term: "Summer 2027",
    skills: "Python, Git, Server Management, Log Monitoring, Linux",
  },
  {
    title: "Backend Services & API Co-op",
    term: "Spring 2027",
    skills: "Java, SQL, Git, REST APIs, Unit Testing",
  },
  {
    title: "Web & Database Application Intern",
    term: "Starts May 2027",
    skills: "Python, Django, HTML, SQL, Git, Software Testing",
  },
  {
    title: "Simulation & Numerical Systems Co-op",
    term: "Starts Jan 2027",
    skills: "MATLAB, Python, Git, Numerical Modeling, Server Management",
  },
  {
    title: "Release & Deployment Support Intern",
    term: "Summer 2027",
    skills: "Python, Git, CI/CD Pipelines, Server Management",
  },
  {
    title: "Enterprise Data & Reporting Co-op",
    term: "Starts Aug 2027",
    skills: "SQL, Python, Git, Query Optimization, Software Testing",
  },
];

function buildInitialCatalog(targetTotal = 50) {
  const list = [...featuredJobs];
  let idx = 0;

  while (list.length < targetTotal) {
    const comp = companies[idx % companies.length];
    const track =
      roleTracks[(idx * 3 + Math.floor(idx / companies.length)) % roleTracks.length];
    const title = `${track.title} (${track.term})`;

    list.push({
      title,
      company: comp.name,
      location: comp.loc,
      start_term: track.term,
      skills: track.skills,
      apply_url: sanitizeUrl("", comp.name),
    });
    idx++;
  }

  return list;
}

const initialCatalog = buildInitialCatalog(50);

export function getAllJobs() {
  const count = db.prepare("SELECT COUNT(*) as total FROM jobs").get().total;
  if (count === 0) {
    const insert = db.prepare(`
      INSERT INTO jobs (title, company, location, start_term, skills, apply_url, match_score, is_saved, is_applied)
      VALUES (@title, @company, @location, @start_term, @skills, @apply_url, @match_score, 0, 0)
    `);
    for (const job of initialCatalog) {
      insert.run({
        ...job,
        apply_url: sanitizeUrl(job.apply_url, job.company),
        match_score: calculateMatchScore(job.skills),
      });
    }
  } else {
    const existing = db.prepare("SELECT id, company, apply_url FROM jobs").all();
    const updateUrl = db.prepare("UPDATE jobs SET apply_url = ? WHERE id = ?");
    for (const row of existing) {
      if (!row.apply_url || /google\.com\/search/i.test(row.apply_url)) {
        updateUrl.run(sanitizeUrl("", row.company), row.id);
      }
    }
  }

  return db.prepare("SELECT * FROM jobs ORDER BY match_score DESC, id ASC").all();
}

export function generateMoreJobs(batchSize = 33, trackedSkills = DEFAULT_MATCH_SKILLS) {
  const existingRows = db.prepare("SELECT title, company FROM jobs").all();
  const existingKeys = new Set(
    existingRows.map((r) => `${r.company}::${r.title}`)
  );

  const insert = db.prepare(`
    INSERT INTO jobs (title, company, location, start_term, skills, apply_url, match_score, is_saved, is_applied)
    VALUES (@title, @company, @location, @start_term, @skills, @apply_url, @match_score, 0, 0)
  `);

  const added = [];
  let cursor = existingKeys.size;

  while (added.length < batchSize && cursor < 350) {
    const comp = companies[(cursor * 2) % companies.length];
    const track =
      roleTracks[(cursor * 5 + Math.floor(cursor / companies.length)) % roleTracks.length];
    const title = `${track.title} – ${comp.name.split(" ")[0]} (${track.term})`;
    const key = `${comp.name}::${title}`;

    if (!existingKeys.has(key)) {
      existingKeys.add(key);
      const skills = track.skills;
      const info = insert.run({
        title,
        company: comp.name,
        location: comp.loc,
        start_term: track.term,
        skills,
        apply_url: sanitizeUrl("", comp.name),
        match_score: calculateMatchScore(skills, trackedSkills),
      });
      added.push(
        db.prepare("SELECT * FROM jobs WHERE id = ?").get(info.lastInsertRowid)
      );
    }
    cursor++;
  }

  return added;
}

export function addJob({
  title,
  company,
  location,
  start_term,
  skills,
  apply_url,
  trackedSkills,
}) {
  const cleanTitle = (title || "").trim();
  const cleanCompany = (company || "").trim();
  const cleanLocation = (location || "Remote").trim();
  const cleanStartTerm = (start_term || "Summer 2027").trim();
  const cleanSkills = (skills || "").trim();
  const cleanApplyUrl = sanitizeUrl(apply_url, cleanCompany);

  if (!cleanTitle || !cleanCompany) {
    throw new Error("Title and company are required.");
  }

  const score = calculateMatchScore(cleanSkills, trackedSkills);
  const info = db
    .prepare(`
      INSERT INTO jobs (title, company, location, start_term, skills, apply_url, match_score, is_saved, is_applied)
      VALUES (@title, @company, @location, @start_term, @skills, @apply_url, @match_score, 0, 0)
    `)
    .run({
      title: cleanTitle,
      company: cleanCompany,
      location: cleanLocation,
      start_term: cleanStartTerm,
      skills: cleanSkills,
      apply_url: cleanApplyUrl,
      match_score: score,
    });

  return db
    .prepare("SELECT * FROM jobs WHERE id = ?")
    .get(info.lastInsertRowid);
}

export function updateJobStatus(id, { is_saved, is_applied }) {
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    throw new Error("Invalid job ID.");
  }

  const existing = db.prepare("SELECT * FROM jobs WHERE id = ?").get(numId);
  if (!existing) {
    throw new Error("Job not found.");
  }

  const nextSaved =
    typeof is_saved === "boolean"
      ? is_saved
        ? 1
        : 0
      : existing.is_saved ?? 0;

  const nextApplied =
    typeof is_applied === "boolean"
      ? is_applied
        ? 1
        : 0
      : existing.is_applied ?? 0;

  db.prepare(
    "UPDATE jobs SET is_saved = @is_saved, is_applied = @is_applied WHERE id = @id"
  ).run({
    id: numId,
    is_saved: nextSaved,
    is_applied: nextApplied,
  });

  return db.prepare("SELECT * FROM jobs WHERE id = ?").get(numId);
}