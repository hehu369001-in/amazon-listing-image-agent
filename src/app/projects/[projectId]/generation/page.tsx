import { redirect } from "next/navigation";

type ProjectGenerationPageProps = {
  params: Promise<{
    projectId: string;
  }>;
};

export default async function ProjectGenerationPage({ params }: ProjectGenerationPageProps) {
  const { projectId } = await params;
  redirect(`/projects/${projectId}`);
}
