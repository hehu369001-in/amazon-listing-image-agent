import { NextResponse } from "next/server";

import {
  exportPromptPackageAsJson,
  exportPromptPackageAsMarkdown,
} from "@/lib/exporters";
import { getProject } from "@/lib/projectStore";

export const runtime = "nodejs";

type ProjectExportRouteContext = {
  params: Promise<{
    projectId: string;
  }>;
};

export async function POST(
  request: Request,
  { params }: ProjectExportRouteContext,
): Promise<NextResponse> {
  const { projectId } = await params;

  try {
    const project = await getProject(projectId);

    if (project === null) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const body = await readJsonBody(request);

    if (body.format === "json") {
      return NextResponse.json({
        format: "json",
        content: exportPromptPackageAsJson(project.output),
      });
    }

    if (body.format === "markdown") {
      return NextResponse.json({
        format: "markdown",
        content: exportPromptPackageAsMarkdown(project.product_name, project.output),
      });
    }

    return NextResponse.json({ error: "Unsupported export format" }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Unable to export project" }, { status: 500 });
  }
}

async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = await request.json();

    if (body !== null && typeof body === "object" && !Array.isArray(body)) {
      return body as Record<string, unknown>;
    }
  } catch {
    return {};
  }

  return {};
}
