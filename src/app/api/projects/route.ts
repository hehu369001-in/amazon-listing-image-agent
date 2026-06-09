import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { createProject, listProjects } from "@/lib/projectStore";

export const runtime = "nodejs";

export async function GET(): Promise<NextResponse> {
  try {
    const projects = await listProjects();

    return NextResponse.json({ projects });
  } catch {
    return NextResponse.json({ error: "Unable to list projects" }, { status: 500 });
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await readJsonBody(request);
    const project = await createProject(body);

    return NextResponse.json(
      { project_id: project.id, status: "created", project },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { error: "Validation failed", issues: error.issues },
        { status: 400 },
      );
    }

    return NextResponse.json({ error: "Unable to create project" }, { status: 500 });
  }
}

async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ZodError([
      {
        code: "custom",
        path: [],
        message: "Request body must be valid JSON",
      },
    ]);
  }
}
