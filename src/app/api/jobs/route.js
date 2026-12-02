import { NextResponse } from "next/server";
import {
  addJob,
  generateMoreJobs,
  getAllJobs,
  updateJobStatus,
} from "@/lib/jobsDb";

export async function GET() {
  try {
    const jobs = getAllJobs();
    return NextResponse.json({ jobs });
  } catch (error) {
    console.error("Failed to load jobs:", error);
    return NextResponse.json(
      { error: "Failed to load jobs from database." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();

    if (body.action === "generateMore") {
      const createdBatch = generateMoreJobs(
        Number(body.count) || 33,
        body.trackedSkills
      );
      const jobs = getAllJobs();
      return NextResponse.json({ added: createdBatch, jobs }, { status: 201 });
    }

    const created = addJob({
      title: body.title,
      company: body.company,
      location: body.location,
      start_term: body.start_term,
      skills: body.skills,
      apply_url: body.apply_url,
      trackedSkills: body.trackedSkills,
    });

    return NextResponse.json({ job: created }, { status: 201 });
  } catch (error) {
    console.error("Failed to create job:", error);
    return NextResponse.json(
      { error: error.message || "Failed to save job to database." },
      { status: 400 }
    );
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json();
    const updated = updateJobStatus(body.id, {
      is_saved: body.is_saved,
      is_applied: body.is_applied,
    });
    return NextResponse.json({ job: updated });
  } catch (error) {
    console.error("Failed to update job status:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update job status." },
      { status: 400 }
    );
  }
}