import { notFound } from "next/navigation";

import { AppShell } from "@/components/AppShell";
import { PromptDetail } from "@/components/PromptDetail";
import { getProject } from "@/lib/projectStore";

type PromptPageProps = {
  params: Promise<{
    projectId: string;
    imageNumber: string;
  }>;
};

export default async function PromptPage({ params }: PromptPageProps) {
  const { projectId, imageNumber } = await params;
  const parsedImageNumber = /^\d+$/.test(imageNumber) ? Number.parseInt(imageNumber, 10) : Number.NaN;
  const project = await getProject(projectId);

  if (project === null || Number.isNaN(parsedImageNumber)) {
    notFound();
  }

  const image = project.output.image_plan.find((item) => item.image_number === parsedImageNumber);

  if (!image) {
    notFound();
  }

  return (
    <AppShell>
      <PromptDetail project={project} image={image} />
    </AppShell>
  );
}
