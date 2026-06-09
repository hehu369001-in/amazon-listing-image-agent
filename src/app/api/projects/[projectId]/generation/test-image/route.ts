import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { getExecutableImageGenerationProvider } from "@/lib/imageGeneration/providers";
import { runImageGenerationSuite } from "@/lib/imageGeneration/queueRunner";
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
    const imageNumber = body.image_number ?? project.output.image_plan[0]?.image_number;
    if (!imageNumber) {
      return NextResponse.json({ error: "Project has no image plan" }, { status: 400 });
    }

    const records = await runImageGenerationSuite({
      project,
      imageNumbers: [imageNumber],
      apiKey: body.api_key,
      settings: body.settings,
      provider: getExecutableImageGenerationProvider(body.settings.provider),
    });

    return NextResponse.json({ generations: records });
  } catch (error) {
    return handleGenerationRouteError(error, "Unable to generate test image");
  }
}

function handleGenerationRouteError(error: unknown, fallback: string): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "Validation failed", issues: error.issues }, { status: 400 });
  }
  return NextResponse.json({ error: error instanceof Error ? error.message : fallback }, { status: 400 });
}
