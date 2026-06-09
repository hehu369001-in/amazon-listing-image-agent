import { NextResponse } from "next/server";

import { listGeneratedImages } from "@/lib/generationStore";
import { getProject } from "@/lib/projectStore";

export const runtime = "nodejs";

type GenerationRouteContext = {
  params: Promise<{
    projectId: string;
  }>;
};

export async function GET(
  _request: Request,
  { params }: GenerationRouteContext,
): Promise<NextResponse> {
  const { projectId } = await params;

  try {
    const project = await getProject(projectId);
    if (project === null) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    return NextResponse.json({ generations: await listGeneratedImages(projectId) });
  } catch {
    return NextResponse.json({ error: "Unable to load generated images" }, { status: 500 });
  }
}
