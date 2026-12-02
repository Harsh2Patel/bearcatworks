"use client";

import { useEffect, useState } from "react";

const INITIAL_SKILLS = [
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

const PAGE_SIZE_OPTIONS = [10, 20, 50];
const DEFAULT_PAGE_STEP = 20;
const EXPAND_BATCH_SIZE = 33;

function buildTailoredResumeAdvice(job, resumeText, trackedSkills) {
  const hasResume = resumeText.trim().length > 0;
  const resumeLower = resumeText.toLowerCase();
  const jobSkillsText = job.skills || "";

  const activeSkills =
    trackedSkills.length > 0 ? trackedSkills : INITIAL_SKILLS;
  const sourceForTracked = hasResume ? resumeLower : jobSkillsText.toLowerCase();
  const matched = activeSkills.filter((skill) => sourceForTracked.includes(skill));
  const score = Math.round((matched.length / activeSkills.length) * 100);

  const jobSkillItems = jobSkillsText
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const jobMatched = hasResume
    ? jobSkillItems.filter((item) => resumeLower.includes(item.toLowerCase()))
    : jobSkillItems;

  const jobMissing = hasResume
    ? jobSkillItems.filter((item) => !resumeLower.includes(item.toLowerCase()))
    : [];

  const cardSuggestion = !hasResume
    ? ""
    : jobMissing.length > 0
    ? `Add to resume for this role: ${jobMissing.join(", ")}`
    : `All skills listed for ${job.company} appear in your resume`;

  const modalSummary = !hasResume
    ? `Paste or scan your resume above to see which skills listed for ${job.title} at ${job.company} are missing from your resume.`
    : jobMissing.length > 0
    ? `Add "${jobMissing.join(", ")}" to your resume if you have experience with them—these are listed on this ${job.company} opening and were not detected in your resume.`
    : `Your resume already includes all skills listed for this ${job.title} opening at ${job.company}.`;

  return {
    hasResume,
    score,
    matched,
    jobMatched,
    jobMissing,
    cardSuggestion,
    modalSummary,
  };
}

function detectSemesters(startText = "") {
  const text = startText.toLowerCase();
  const matches = new Set();

  if (
    text.includes("spring") ||
    /\b(jan|january|feb|february|mar|march|apr|april)\b/.test(text)
  ) {
    matches.add("spring");
  }

  if (
    text.includes("summer") ||
    /\b(may|jun|june|jul|july)\b/.test(text)
  ) {
    matches.add("summer");
  }

  if (
    text.includes("fall") ||
    text.includes("autumn") ||
    /\b(aug|august|sep|sept|september|oct|october)\b/.test(text)
  ) {
    matches.add("fall");
  }

  if (
    text.includes("winter") ||
    /\b(nov|november|dec|december)\b/.test(text)
  ) {
    matches.add("winter");
  }

  return Array.from(matches);
}

function getJobExternalUrl(job) {
  const raw = (job.apply_url || "").trim();
  if (raw && !/google\.com\/search/i.test(raw)) {
    if (/^https?:\/\//i.test(raw)) return raw;
    return "https://" + raw;
  }
  return "https://www.careers.jnj.com";
}

function BearcatWorksBanner() {
  return (
    <header className="bg-black border-b-2 border-[#E00122] px-6 py-3.5">
      <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="bg-white rounded-lg px-2.5 py-1.5 flex items-center justify-center shrink-0">
            <img
              src="/University_of_Cincinnati_logo.svg"
              alt="University of Cincinnati"
              className="h-9 w-auto object-contain"
            />
          </div>

          <div className="h-8 w-px bg-zinc-800 hidden sm:block" />

          <div>
            <h1
              style={{
                fontFamily:
                  'var(--font-montserrat), "Montserrat", "Futura", "Century Gothic", sans-serif',
              }}
              className="text-xl sm:text-2xl uppercase tracking-[0.22em] text-white leading-none"
            >
              <span className="font-bold text-[#E00122]">BEARCAT</span>
              <span className="font-light text-zinc-200">WORKS</span>
            </h1>
            <p
              style={{
                fontFamily:
                  'var(--font-baskerville), "Libre Baskerville", Georgia, serif',
              }}
              className="text-xs tracking-wide text-zinc-400 mt-1.5"
            >
              Hire Bearcats · Students &amp; Co-ops
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}

export default function HomePage() {
  const [jobs, setJobs] = useState([]);
  const [listTab, setListTab] = useState("all");
  const [pageStep, setPageStep] = useState(DEFAULT_PAGE_STEP);
  const [currentPage, setCurrentPage] = useState(1);
  const [minScore, setMinScore] = useState(0);
  const [resumeText, setResumeText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [trackedSkills, setTrackedSkills] = useState(INITIAL_SKILLS);
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [newSkillInput, setNewSkillInput] = useState("");
  const [startSemester, setStartSemester] = useState("all");
  const [scanStatus, setScanStatus] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [isGeneratingMore, setIsGeneratingMore] = useState(false);

  const [selectedJobId, setSelectedJobId] = useState(null);
  const [previewData, setPreviewData] = useState(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  const [showAddJob, setShowAddJob] = useState(false);
  const [jobTitle, setJobTitle] = useState("");
  const [jobCompany, setJobCompany] = useState("");
  const [jobLocation, setJobLocation] = useState("");
  const [jobStartTerm, setJobStartTerm] = useState("");
  const [jobSkillsInput, setJobSkillsInput] = useState("");
  const [jobApplyUrl, setJobApplyUrl] = useState("");
  const [jobFormStatus, setJobFormStatus] = useState("");
  const [isSavingJob, setIsSavingJob] = useState(false);

  useEffect(() => {
    fetch("/api/jobs")
      .then((res) => res.json())
      .then((data) => setJobs(data.jobs || []))
      .catch((err) => console.error("Failed to fetch jobs:", err));
  }, []);

  useEffect(() => {
    if (!selectedJobId) return;

    function onKeyDown(e) {
      if (e.key === "Escape") {
        setSelectedJobId(null);
        setPreviewData(null);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedJobId]);

  async function handleOpenJobModal(job) {
    setSelectedJobId(job.id);
    setPreviewData(null);
    setIsLoadingPreview(true);

    const targetUrl = getJobExternalUrl(job);
    try {
      const res = await fetch(
        `/api/job-preview?url=${encodeURIComponent(targetUrl)}`
      );
      const data = await res.json();
      setPreviewData(data);
    } catch {
      setPreviewData({
        ok: false,
        finalUrl: targetUrl,
        reason: "Unable to load live preview from the company site.",
      });
    } finally {
      setIsLoadingPreview(false);
    }
  }

  async function handleToggleFlag(job, field) {
    const currentValue = Boolean(job[field]);
    const nextValue = !currentValue;

    setJobs((prev) =>
      prev.map((item) =>
        item.id === job.id
          ? { ...item, [field]: nextValue ? 1 : 0 }
          : item
      )
    );

    try {
      const response = await fetch("/api/jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: job.id,
          [field]: nextValue,
        }),
      });
      const data = await response.json();
      if (response.ok && data.job) {
        setJobs((prev) =>
          prev.map((item) => (item.id === job.id ? data.job : item))
        );
      }
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  }

  async function handleResumeFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    setScanStatus("Scanning " + file.name + "...");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/parse-resume", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        setScanStatus(data.error || "Could not scan resume.");
        return;
      }

      setResumeText(data.text || "");
      setScanStatus(
        "Scanned " + file.name + " (" + (data.text || "").length + " characters)"
      );
    } catch (err) {
      console.error("Upload failed:", err);
      setScanStatus("Error scanning resume file.");
    } finally {
      setIsScanning(false);
      event.target.value = "";
    }
  }

  async function handleCreateJob(event) {
    event.preventDefault();
    setJobFormStatus("");

    if (!jobTitle.trim() || !jobCompany.trim()) {
      setJobFormStatus("Please enter both a job title and company.");
      return;
    }

    setIsSavingJob(true);
    try {
      const response = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: jobTitle,
          company: jobCompany,
          location: jobLocation || "Remote",
          start_term: jobStartTerm || "Summer 2027",
          skills: jobSkillsInput || "Python, SQL, Git",
          apply_url: jobApplyUrl,
          trackedSkills,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setJobFormStatus(data.error || "Could not add job.");
        return;
      }

      setJobs((prev) => [data.job, ...prev]);
      setJobTitle("");
      setJobCompany("");
      setJobLocation("");
      setJobStartTerm("");
      setJobSkillsInput("");
      setJobApplyUrl("");
      setCurrentPage(1);
      setJobFormStatus('Saved "' + data.job.title + '" to SQLite database.');
    } catch (err) {
      console.error("Failed to create job:", err);
      setJobFormStatus("Network error while saving job.");
    } finally {
      setIsSavingJob(false);
    }
  }

  function handlePageStepChange(newStep) {
    setPageStep(newStep);
    setCurrentPage(1);
  }

  function handlePrevPage() {
    setCurrentPage((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 140, behavior: "smooth" });
  }

  function handleNextPage() {
    setCurrentPage((prev) => Math.min(totalPages, prev + 1));
    window.scrollTo({ top: 140, behavior: "smooth" });
  }

  async function handleLoadMoreOpenings() {
    setIsGeneratingMore(true);
    try {
      const previousLength = scoredJobs.length;
      const response = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generateMore",
          count: EXPAND_BATCH_SIZE,
          trackedSkills,
        }),
      });
      const data = await response.json();
      if (response.ok && Array.isArray(data.jobs)) {
        setJobs(data.jobs);
        const nextPageNumber = Math.max(
          1,
          Math.floor(previousLength / pageStep) + 1
        );
        setCurrentPage(nextPageNumber);
        window.scrollTo({ top: 140, behavior: "smooth" });
      }
    } catch (err) {
      console.error("Failed to load more openings:", err);
    } finally {
      setIsGeneratingMore(false);
    }
  }

  function toggleSkill(skill) {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
    setCurrentPage(1);
  }

  function handleRemoveTrackedSkill(skillToRemove) {
    setTrackedSkills((prev) => prev.filter((s) => s !== skillToRemove));
    setSelectedSkills((prev) => prev.filter((s) => s !== skillToRemove));
    setCurrentPage(1);
  }

  function handleAddSkill(event) {
    event.preventDefault();
    const cleaned = newSkillInput.trim().toLowerCase();
    if (!cleaned) return;

    if (!trackedSkills.includes(cleaned)) {
      setTrackedSkills((prev) => [...prev, cleaned]);
    }
    if (!selectedSkills.includes(cleaned)) {
      setSelectedSkills((prev) => [...prev, cleaned]);
    }
    setNewSkillInput("");
    setCurrentPage(1);
  }

  const savedCount = jobs.filter((j) => Boolean(j.is_saved)).length;
  const appliedCount = jobs.filter((j) => Boolean(j.is_applied)).length;

  const allScoredJobs = jobs.map((job) => {
    const advice = buildTailoredResumeAdvice(job, resumeText, trackedSkills);
    const displayScore = advice.hasResume ? advice.score : job.match_score;
    return {
      ...job,
      displayScore,
      advice,
      hasResume: advice.hasResume,
    };
  });

  const selectedJob =
    allScoredJobs.find((item) => item.id === selectedJobId) || null;

  const scoredJobs = allScoredJobs.filter((job) => {
    if (listTab === "saved" && !job.is_saved) return false;
    if (listTab === "applied" && !job.is_applied) return false;

    const matchesScore = job.displayScore >= minScore;

    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      job.title.toLowerCase().includes(q) ||
      job.company.toLowerCase().includes(q) ||
      (job.location || "").toLowerCase().includes(q) ||
      (job.start_term || "").toLowerCase().includes(q) ||
      (job.skills || "").toLowerCase().includes(q);

    const jobSkillsLower = (job.skills || "").toLowerCase();
    const matchesAllSelectedSkills =
      selectedSkills.length === 0 ||
      selectedSkills.every((skill) => jobSkillsLower.includes(skill));

    const detectedTerms = detectSemesters(
      (job.start_term || "") + " " + (job.title || "")
    );
    const matchesSemester =
      startSemester === "all" || detectedTerms.includes(startSemester);

    return (
      matchesScore &&
      matchesQuery &&
      matchesAllSelectedSkills &&
      matchesSemester
    );
  });

  const totalPages = Math.max(1, Math.ceil(scoredJobs.length / pageStep));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * pageStep;
  const endIndex = Math.min(startIndex + pageStep, scoredJobs.length);
  const visibleJobs = scoredJobs.slice(startIndex, endIndex);
  const hasPrevPage = safePage > 1;
  const hasNextPage = safePage < totalPages;
  const atLastPage = scoredJobs.length > 0 && safePage === totalPages;

  const hasActiveFilters =
    listTab !== "all" ||
    minScore > 0 ||
    searchQuery.trim() !== "" ||
    selectedSkills.length > 0 ||
    startSemester !== "all";

  function resetFilters() {
    setListTab("all");
    setMinScore(0);
    setSearchQuery("");
    setSelectedSkills([]);
    setStartSemester("all");
    setCurrentPage(1);
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      <BearcatWorksBanner />

      <div className="max-w-5xl mx-auto px-6 py-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-zinc-900/70 border border-zinc-800 rounded-xl p-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setListTab("all");
                setCurrentPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                listTab === "all"
                  ? "bg-[#E00122] border-[#E00122] text-white"
                  : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700"
              }`}
            >
              All Openings ({jobs.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setListTab("saved");
                setCurrentPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                listTab === "saved"
                  ? "bg-white border-white text-black"
                  : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700"
              }`}
            >
              Shortlisted / Saved ({savedCount})
            </button>

            <button
              type="button"
              onClick={() => {
                setListTab("applied");
                setCurrentPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                listTab === "applied"
                  ? "bg-[#E00122]/25 border-[#E00122] text-[#ff8596]"
                  : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700"
              }`}
            >
              Applications Submitted ({appliedCount})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAddJob((prev) => !prev)}
              className="text-xs font-semibold bg-[#E00122] hover:bg-[#b8011c] text-white px-3.5 py-1.5 rounded-lg transition"
            >
              {showAddJob ? "Hide Add Job Form" : "+ Add Job Listing"}
            </button>

            <label className="text-xs bg-zinc-950 border border-zinc-800 px-3 py-1.5 rounded-lg text-zinc-300">
              Per Page:{" "}
              <select
                value={pageStep}
                onChange={(e) => handlePageStepChange(Number(e.target.value))}
                className="bg-transparent font-semibold text-white focus:outline-none ml-1"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size} className="bg-zinc-900">
                    {size}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs bg-zinc-950 border border-zinc-800 px-3 py-1.5 rounded-lg text-zinc-300">
              Min Match:{" "}
              <span className="font-semibold text-[#ff6b81]">{minScore}%</span>
              <input
                type="range"
                min="0"
                max="100"
                step="10"
                value={minScore}
                onChange={(e) => {
                  setMinScore(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="ml-2.5 align-middle accent-[#E00122]"
              />
            </label>
          </div>
        </div>

        {showAddJob && (
          <form
            onSubmit={handleCreateJob}
            className="bg-zinc-900 border border-[#E00122]/40 rounded-xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Post New Co-op / Internship to BearcatWorks (SQLite)
              </h2>
              {jobFormStatus && (
                <span className="text-xs text-[#ff6b81] font-medium">
                  {jobFormStatus}
                </span>
              )}
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="Role Title (e.g. Software Engineer Co-op)"
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-[#E00122]"
              />
              <input
                type="text"
                value={jobCompany}
                onChange={(e) => setJobCompany(e.target.value)}
                placeholder="Company (e.g. Siemens)"
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-[#E00122]"
              />
              <input
                type="text"
                value={jobLocation}
                onChange={(e) => setJobLocation(e.target.value)}
                placeholder="Location (e.g. Cincinnati, OH or Remote)"
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-[#E00122]"
              />
              <input
                type="text"
                value={jobStartTerm}
                onChange={(e) => setJobStartTerm(e.target.value)}
                placeholder="Start Date / Term (e.g. Starts Aug 2027 or Summer 2027)"
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-[#E00122]"
              />
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <input
                type="text"
                value={jobSkillsInput}
                onChange={(e) => setJobSkillsInput(e.target.value)}
                placeholder="Required Skills (e.g. Python, SQL, Software Testing, Git)"
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-[#E00122]"
              />
              <input
                type="text"
                value={jobApplyUrl}
                onChange={(e) => setJobApplyUrl(e.target.value)}
                placeholder="Direct Job / Careers URL (e.g. https://company.com/job/123)"
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-[#E00122]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSavingJob}
                className="bg-[#E00122] hover:bg-[#b8011c] disabled:opacity-50 text-white font-semibold text-sm px-4 py-2 rounded-lg transition"
              >
                {isSavingJob ? "Saving..." : "Save to BearcatWorks DB"}
              </button>
            </div>
          </form>
        )}

        <section className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label htmlFor="resume-input" className="text-sm font-semibold text-white">
                Scan or Paste Resume for Live Skill Matching &amp; Role-Specific Additions
              </label>

              <label className="text-xs font-semibold bg-[#E00122] hover:bg-[#b8011c] text-white px-3 py-1.5 rounded-lg cursor-pointer transition">
                {isScanning ? "Scanning..." : "Upload .pdf / .docx / .txt"}
                <input
                  type="file"
                  accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown"
                  onChange={handleResumeFileChange}
                  disabled={isScanning}
                  className="hidden"
                />
              </label>
            </div>

            <textarea
              id="resume-input"
              rows={4}
              value={resumeText}
              onChange={(e) => {
                setResumeText(e.target.value);
                if (scanStatus) setScanStatus("");
              }}
              placeholder="Upload your .pdf or .docx resume above, or paste your resume text here to see what each job listing requires that isn't on your resume yet..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-sm text-zinc-100 focus:outline-none focus:border-[#E00122]"
            />

            {(scanStatus || resumeText.trim()) && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-emerald-400 font-medium">
                  {scanStatus || "Live BearcatWorks resume matching active"}
                </span>
                {resumeText.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setResumeText("");
                      setScanStatus("");
                    }}
                    className="text-zinc-400 hover:text-white underline"
                  >
                    Clear resume
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-3 pt-3 border-t border-zinc-800">
            <div className="md:col-span-2">
              <label
                htmlFor="job-search"
                className="block text-xs font-medium text-zinc-400 mb-1"
              >
                Keyword Search (Role, Company, Location, Skill)
              </label>
              <input
                id="job-search"
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search e.g. Cincinnati, Johnson & Johnson, Python, SQL..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-[#E00122]"
              />
            </div>

            <div>
              <label
                htmlFor="start-semester"
                className="block text-xs font-medium text-zinc-400 mb-1"
              >
                Co-op / Internship Term
              </label>
              <select
                id="start-semester"
                value={startSemester}
                onChange={(e) => {
                  setStartSemester(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-[#E00122]"
              >
                <option value="all">All Semesters</option>
                <option value="spring">Spring (Jan–Apr)</option>
                <option value="summer">Summer (May–Jul)</option>
                <option value="fall">Fall (Aug–Oct)</option>
                <option value="winter">Winter (Nov–Dec)</option>
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-400">
                Filter by Required Job Skills (select one or more)
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs text-[#ff6b81] hover:underline font-medium"
                >
                  Reset all filters
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedSkills([]);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                  selectedSkills.length === 0
                    ? "bg-[#E00122] border-[#E00122] text-white"
                    : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-600"
                }`}
              >
                All Skills
              </button>
              {trackedSkills.map((skill) => {
                const isActive = selectedSkills.includes(skill);
                return (
                  <span
                    key={skill}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition ${
                      isActive
                        ? "bg-[#E00122] border-[#E00122] text-white"
                        : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-600"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSkill(skill)}
                      className="capitalize"
                    >
                      {skill}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveTrackedSkill(skill)}
                      title={`Remove ${skill}`}
                      className="text-white/70 hover:text-white leading-none"
                    >
                      ×
                    </button>
                  </span>
                );
              })}
            </div>

            <form onSubmit={handleAddSkill} className="flex gap-2 max-w-sm">
              <input
                type="text"
                value={newSkillInput}
                onChange={(e) => setNewSkillInput(e.target.value)}
                placeholder="Add custom skill (e.g. javafx, node, c++)..."
                className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-100 focus:outline-none focus:border-[#E00122]"
              />
              <button
                type="submit"
                className="bg-zinc-800 hover:bg-zinc-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition"
              >
                + Add Skill
              </button>
            </form>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
          <span>
            {scoredJobs.length > 0 ? (
              <>
                Showing{" "}
                <strong className="text-white">
                  {startIndex + 1}–{endIndex}
                </strong>{" "}
                of <strong className="text-white">{scoredJobs.length}</strong>{" "}
              </>
            ) : (
              <>
                Showing <strong className="text-white">0 of 0</strong>{" "}
              </>
            )}
            {listTab === "saved"
              ? "shortlisted jobs"
              : listTab === "applied"
              ? "submitted applications"
              : "co-op & internship openings"}
            {selectedSkills.length > 0 && (
              <>
                {" "}
                matching:{" "}
                <strong className="text-[#ff6b81]">
                  {selectedSkills.join(" + ")}
                </strong>
              </>
            )}
          </span>

          {scoredJobs.length > 0 && (
            <span>
              Page <strong className="text-white">{safePage}</strong> of{" "}
              <strong className="text-white">{totalPages}</strong>
            </span>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {visibleJobs.map((job) => {
            const isSaved = Boolean(job.is_saved);
            const isApplied = Boolean(job.is_applied);

            return (
              <div
                key={job.id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenJobModal(job)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleOpenJobModal(job);
                  }
                }}
                className="cursor-pointer bg-zinc-900 hover:bg-zinc-800/90 border border-zinc-800 hover:border-[#E00122]/60 rounded-xl p-5 transition flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-bold text-white">{job.title}</h2>
                    <span className="text-xs font-bold bg-[#E00122]/20 text-[#ff758a] border border-[#E00122]/40 px-2.5 py-1 rounded-full shrink-0">
                      {job.displayScore}% Match
                    </span>
                  </div>

                  <p className="text-zinc-300 text-sm mt-1">
                    {job.company} · {job.location}
                  </p>

                  {job.start_term && (
                    <p className="text-zinc-200 text-xs mt-1.5 font-medium">
                      Start Term: <span className="text-[#ff758a]">{job.start_term}</span>
                    </p>
                  )}

                  <p className="text-zinc-400 text-xs mt-2">
                    {job.hasResume
                      ? "Resume Matches: " + (job.advice.matched.join(", ") || "None")
                      : "Listed for Role: " + job.skills}
                  </p>

                  {job.hasResume && job.advice.cardSuggestion && (
                    <p className="text-amber-300 text-xs mt-1.5 leading-snug">
                      {job.advice.cardSuggestion}
                    </p>
                  )}

                  {(isSaved || isApplied) && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {isSaved && (
                        <span className="text-[11px] font-semibold bg-white/10 text-white border border-white/30 px-2 py-0.5 rounded-full">
                          Shortlisted
                        </span>
                      )}
                      {isApplied && (
                        <span className="text-[11px] font-semibold bg-[#E00122]/20 text-[#ff8596] border border-[#E00122]/40 px-2 py-0.5 rounded-full">
                          Applied
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div
                  onClick={(e) => e.stopPropagation()}
                  className="pt-3 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleFlag(job, "is_saved")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                        isSaved
                          ? "bg-white border-white text-black"
                          : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-600"
                      }`}
                    >
                      {isSaved ? "★ Shortlisted" : "☆ Shortlist"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleFlag(job, "is_applied")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                        isApplied
                          ? "bg-[#E00122] border-[#E00122] text-white"
                          : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-600"
                      }`}
                    >
                      {isApplied ? "✓ Applied" : "Mark Applied"}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenJobModal(job)}
                    className="text-[#ff6b81] hover:underline text-xs font-semibold"
                  >
                    Role details &amp; gaps ↗
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {scoredJobs.length > 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-zinc-400">
              Page{" "}
              <strong className="text-white">
                {safePage} of {totalPages}
              </strong>{" "}
              ({startIndex + 1}–{endIndex} of {scoredJobs.length} openings)
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {hasPrevPage && (
                <button
                  type="button"
                  onClick={handlePrevPage}
                  className="bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
                >
                  ← Previous Page
                </button>
              )}

              {hasNextPage && (
                <button
                  type="button"
                  onClick={handleNextPage}
                  className="bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
                >
                  Next Page →
                </button>
              )}

              {atLastPage && listTab === "all" && (
                <button
                  type="button"
                  onClick={handleLoadMoreOpenings}
                  disabled={isGeneratingMore}
                  className="bg-[#E00122] hover:bg-[#b8011c] disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-lg transition"
                >
                  {isGeneratingMore
                    ? "Loading More Openings..."
                    : `Load More Openings (+${EXPAND_BATCH_SIZE})`}
                </button>
              )}
            </div>
          </div>
        )}

        {scoredJobs.length === 0 && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 text-center text-sm text-zinc-400 space-y-2">
            <p>
              {listTab === "saved"
                ? "No shortlisted jobs match the current filters."
                : listTab === "applied"
                ? "No submitted applications match the current filters."
                : "No openings match the current filters or minimum score threshold."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[#ff6b81] hover:underline text-xs font-medium"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Role Details & Resume Additions Pop-Up Modal */}
      {selectedJob && (
        <div
          onClick={() => {
            setSelectedJobId(null);
            setPreviewData(null);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-zinc-900 border-2 border-[#E00122]/60 rounded-2xl p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold bg-[#E00122] text-white px-2.5 py-1 rounded-full">
                    {selectedJob.displayScore ?? selectedJob.match_score}% Match
                  </span>
                  {selectedJob.start_term && (
                    <span className="text-xs font-semibold bg-zinc-800 text-zinc-200 px-2.5 py-1 rounded-full">
                      {selectedJob.start_term}
                    </span>
                  )}
                </div>
                <h2 className="text-2xl font-bold text-white mt-2">
                  {selectedJob.title}
                </h2>
                <p className="text-zinc-300 text-sm mt-1">
                  {selectedJob.company} · {selectedJob.location}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedJobId(null);
                  setPreviewData(null);
                }}
                className="text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded-lg text-xs font-semibold transition"
              >
                Close ✕
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Listed on This Job Opening
              </h3>
              <p className="text-sm text-zinc-200 bg-zinc-950 border border-zinc-800 rounded-xl p-3.5">
                {selectedJob.skills || "General software & engineering skills"}
              </p>
            </div>

            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#ff6b81]">
                What to Add to Your Resume for {selectedJob.title}
              </h3>

              <p className="text-xs text-zinc-200 leading-relaxed">
                {selectedJob.advice.modalSummary}
              </p>

              {selectedJob.hasResume && (
                <div className="space-y-2 text-xs pt-1">
                  <div>
                    <span className="text-zinc-400">
                      Already on Resume for This Role:{" "}
                    </span>
                    <span className="text-emerald-400 font-medium">
                      {selectedJob.advice.jobMatched.length > 0
                        ? selectedJob.advice.jobMatched.join(", ")
                        : "None of the listed items detected yet"}
                    </span>
                  </div>

                  <div>
                    <span className="text-zinc-400">
                      Listed on Job Opening, Missing from Resume:{" "}
                    </span>
                    <span className="text-amber-300 font-medium">
                      {selectedJob.advice.jobMissing.length > 0
                        ? selectedJob.advice.jobMissing.join(", ")
                        : "None — all listed items found"}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Company Listing Info
                </h3>
                <span className="text-[11px] text-zinc-500 truncate max-w-xs">
                  {getJobExternalUrl(selectedJob)}
                </span>
              </div>

              {isLoadingPreview && (
                <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-sm text-zinc-400">
                  Fetching role details from company site...
                </div>
              )}

              {!isLoadingPreview && previewData?.ok && (
                <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-3">
                  {previewData.pageTitle && (
                    <p className="text-sm font-semibold text-[#ff6b81]">
                      {previewData.pageTitle}
                    </p>
                  )}
                  {previewData.description && (
                    <p className="text-sm text-zinc-200 leading-relaxed">
                      {previewData.description}
                    </p>
                  )}
                  {Array.isArray(previewData.highlights) &&
                    previewData.highlights.length > 0 && (
                      <ul className="list-disc list-inside space-y-1.5 text-xs text-zinc-300 pt-1">
                        {previewData.highlights.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    )}
                  {!previewData.description &&
                    (!previewData.highlights ||
                      previewData.highlights.length === 0) && (
                      <p className="text-xs text-zinc-400">
                        Page responded, but full role description loads inside the company portal.
                      </p>
                    )}
                </div>
              )}

              {!isLoadingPreview && previewData && !previewData.ok && (
                <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 space-y-2 text-xs text-zinc-300">
                  <p className="text-amber-300 font-medium">
                    {previewData.reason}
                  </p>
                  <p className="text-zinc-400 leading-relaxed">
                    Open the company posting directly below to view the full description and apply on their site.
                  </p>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleFlag(selectedJob, "is_saved")}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition ${
                    Boolean(selectedJob.is_saved)
                      ? "bg-white border-white text-black"
                      : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-600"
                  }`}
                >
                  {Boolean(selectedJob.is_saved) ? "★ Shortlisted" : "☆ Shortlist Job"}
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleFlag(selectedJob, "is_applied")}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition ${
                    Boolean(selectedJob.is_applied)
                      ? "bg-[#E00122] border-[#E00122] text-white"
                      : "bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-600"
                  }`}
                >
                  {Boolean(selectedJob.is_applied)
                    ? "✓ Marked Applied"
                    : "Mark Applied"}
                </button>
              </div>

              <a
                href={getJobExternalUrl(selectedJob)}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#E00122] hover:bg-[#b8011c] text-white text-xs font-semibold px-4 py-2 rounded-lg transition"
              >
                Open on Company Website ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}