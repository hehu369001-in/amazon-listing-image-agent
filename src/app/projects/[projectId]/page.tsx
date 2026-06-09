import { notFound } from "next/navigation";

import { AppShell } from "@/components/AppShell";
import { ResultSummary } from "@/components/ResultSummary";
import { getProject } from "@/lib/projectStore";

type ProjectPageProps = {
  params: Promise<{
    projectId: string;
  }>;
};

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { projectId } = await params;
  const project = await getProject(projectId);

  if (project === null) {
    notFound();
  }

  return (
    <AppShell>
      <ResultSummary project={project} />
    </AppShell>
  );
}
