import { NextResponse } from "next/server";

import { deleteProject, getProject } from "@/lib/projectStore";

export const runtime = "nodejs";

type ProjectRouteContext = {
  params: Promise<{
    projectId: string;
  }>;
};

export async function GET(
  _request: Request,
  { params }: ProjectRouteContext,
): Promise<NextResponse> {
  const { projectId } = await params;

  try {
    const project = await getProject(projectId);

    if (project === null) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    return NextResponse.json({ project });
  } catch {
    return NextResponse.json({ error: "Unable to load project" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: ProjectRouteContext,
): Promise<NextResponse> {
  const { projectId } = await params;

  try {
    const deleted = await deleteProject(projectId);

    if (!deleted) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    return NextResponse.json({ status: "deleted" });
  } catch {
    return NextResponse.json({ error: "Unable to delete project" }, { status: 500 });
  }
}
