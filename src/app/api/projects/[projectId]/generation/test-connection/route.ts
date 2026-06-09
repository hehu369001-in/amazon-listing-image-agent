import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { getExecutableImageGenerationProvider } from "@/lib/imageGeneration/providers";
import { getProject } from "@/lib/projectStore";
import { imageGenerationRequestSchema } from "@/lib/schemas";

export const runtime = "nodejs";

type GenerationRouteContext = {
  params: Promise<{
    projectId: string;
  }>;
};

export async function POST(
  request: Request,
  { params }: GenerationRouteContext,
): Promise<NextResponse> {
  const { projectId } = await params;

  try {
    const project = await getProject(projectId);
    if (project === null) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const body = imageGenerationRequestSchema.parse(await request.json());
    const provider = getExecutableImageGenerationProvider(body.settings.provider);
    const result = await provider.testConnection({
      api_key: body.api_key,
      model: body.settings.model,
      custom_base_url: body.settings.custom_base_url,
    });

    return NextResponse.json(result);
  } catch (error) {
    return handleGenerationRouteError(error, "Unable to test provider connection");
  }
}

function handleGenerationRouteError(error: unknown, fallback: string): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "Validation failed", issues: error.issues }, { status: 400 });
  }
  return NextResponse.json({ error: error instanceof Error ? error.message : fallback }, { status: 400 });
}
